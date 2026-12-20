"use server";

import { revalidatePath } from "next/cache";
import {
  getDaysInMonth,
  getTodayDateStr,
  isValidDateStr,
  isValidMonthStr,
  shiftMonth,
} from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type {
  ActionResult,
  Category,
  CategoryBreakdownItem,
  MonthlyReportData,
  Transaction,
  TransactionInput,
} from "@/lib/types";

function isMissingPocketColumnError(error: {
  code?: string;
  message?: string;
}): boolean {
  const code = error.code ?? "";
  const msg = (error.message ?? "").toLowerCase();
  return (
    code === "42703" ||
    code === "PGRST204" ||
    (msg.includes("pocket_id") &&
      (msg.includes("column") || msg.includes("schema cache")))
  );
}

function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    category_id: Number(row.category_id),
    pocket_id:
      row.pocket_id === null || row.pocket_id === undefined
        ? null
        : Number(row.pocket_id),
    amount: Number(row.amount),
    transaction_date: String(row.transaction_date),
    note: row.note === null || row.note === undefined ? null : String(row.note),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function validateTransactionInput(input: TransactionInput): string | null {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Nominal harus lebih dari Rp 0.";
  }
  if (!Number.isInteger(input.category_id) || input.category_id <= 0) {
    return "Kategori tidak valid.";
  }
  if (!isValidDateStr(input.transaction_date)) {
    return "Format tanggal tidak valid.";
  }
  if (input.note && input.note.length > 255) {
    return "Catatan maksimal 255 karakter.";
  }
  return null;
}

export async function addTransaction(
  input: TransactionInput
): Promise<ActionResult<Transaction>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateTransactionInput(input);
  if (validationError) {
    return { success: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const pocketId =
    input.pocket_id === null || input.pocket_id === undefined
      ? null
      : Number(input.pocket_id);

  const basePayload = {
    user_id: user.id,
    category_id: input.category_id,
    amount: Math.round(input.amount),
    transaction_date: input.transaction_date,
    note: input.note?.trim() || null,
  };

  let { data, error } = await supabase
    .from("transactions")
    .insert({ ...basePayload, pocket_id: pocketId })
    .select("*")
    .single();

  // Graceful fallback if migration 0003_budget_pockets.sql hasn't been run yet
  if (error && isMissingPocketColumnError(error)) {
    const retry = await supabase
      .from("transactions")
      .insert(basePayload)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { success: false, error: error?.message ?? "Gagal menyimpan transaksi." };
  }

  // Automatically remove Zero-Spend flag on the same date if present
  await supabase
    .from("daily_logs")
    .delete()
    .eq("user_id", user.id)
    .eq("log_date", input.transaction_date);

  revalidatePath("/");
  revalidatePath("/pockets");
  revalidatePath("/reports");

  return { success: true, data: normalizeTransaction(data as Record<string, unknown>) };
}

export async function updateTransaction(
  id: number,
  input: TransactionInput
): Promise<ActionResult<Transaction>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateTransactionInput(input);
  if (validationError) {
    return { success: false, error: validationError };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const pocketId =
    input.pocket_id === null || input.pocket_id === undefined
      ? null
      : Number(input.pocket_id);

  const basePayload = {
    category_id: input.category_id,
    amount: Math.round(input.amount),
    transaction_date: input.transaction_date,
    note: input.note?.trim() || null,
  };

  let { data, error } = await supabase
    .from("transactions")
    .update({ ...basePayload, pocket_id: pocketId })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error && isMissingPocketColumnError(error)) {
    const retry = await supabase
      .from("transactions")
      .update(basePayload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error || !data) {
    return { success: false, error: error?.message ?? "Gagal memperbarui transaksi." };
  }

  await supabase
    .from("daily_logs")
    .delete()
    .eq("user_id", user.id)
    .eq("log_date", input.transaction_date);

  revalidatePath("/");
  revalidatePath("/pockets");
  revalidatePath("/reports");

  return { success: true, data: normalizeTransaction(data as Record<string, unknown>) };
}

export async function deleteTransaction(id: number): Promise<ActionResult> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/");
  revalidatePath("/pockets");
  revalidatePath("/reports");

  return { success: true };
}

export async function getMonthlyReport(
  month: string
): Promise<ActionResult<MonthlyReportData>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  if (!isValidMonthStr(month)) {
    return { success: false, error: "Format bulan harus YYYY-MM." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const startDate = `${month}-01`;
  const nextMonthStart = `${shiftMonth(month, 1)}-01`;

  const [catRes, txRes, logRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .or(`user_id.is.null,user_id.eq.${user.id}`)
      .order("id", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .gte("transaction_date", startDate)
      .lt("transaction_date", nextMonthStart)
      .order("transaction_date", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("daily_logs")
      .select("log_date, is_zero_spend")
      .eq("user_id", user.id)
      .eq("is_zero_spend", true)
      .gte("log_date", startDate)
      .lt("log_date", nextMonthStart),
  ]);

  if (catRes.error || txRes.error || logRes.error) {
    return {
      success: false,
      error:
        catRes.error?.message ??
        txRes.error?.message ??
        logRes.error?.message ??
        "Gagal memuat laporan bulanan.",
    };
  }

  const categories: Category[] = (catRes.data ?? []).map((c) => ({
    id: Number(c.id),
    user_id: c.user_id ? String(c.user_id) : null,
    name: String(c.name),
    icon: String(c.icon),
    color: String(c.color),
    is_active: Boolean(c.is_active),
  }));

  const fallbackCat: Category = categories[categories.length - 1] ?? {
    id: 0,
    user_id: null,
    name: "Lainnya",
    icon: "package",
    color: "#71717A",
    is_active: true,
  };
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const txs = (txRes.data ?? []).map((r) =>
    normalizeTransaction(r as Record<string, unknown>)
  );

  const totalAmount = txs.reduce((sum, tx) => sum + tx.amount, 0);
  const daysInMonth = getDaysInMonth(month);
  const today = getTodayDateStr();
  const currentMonth = today.slice(0, 7);
  const daysElapsed =
    month === currentMonth ? Number(today.slice(8, 10)) : daysInMonth;
  const avgPerDay = daysElapsed > 0 ? totalAmount / daysElapsed : 0;

  const breakdownMap = new Map<number, { category: Category; total: number; count: number }>();
  for (const tx of txs) {
    const category = catMap.get(tx.category_id) ?? fallbackCat;
    const prev = breakdownMap.get(category.id) ?? {
      category,
      total: 0,
      count: 0,
    };
    prev.total += tx.amount;
    prev.count += 1;
    breakdownMap.set(category.id, prev);
  }

  const categoryBreakdown: CategoryBreakdownItem[] = Array.from(breakdownMap.values())
    .map((item) => ({
      ...item,
      percentage: totalAmount > 0 ? (item.total / totalAmount) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const dailyTotalsMap = new Map<string, number>();
  for (const tx of txs) {
    dailyTotalsMap.set(
      tx.transaction_date,
      (dailyTotalsMap.get(tx.transaction_date) ?? 0) + tx.amount
    );
  }

  const dailyTotals = Array.from({ length: daysInMonth }, (_, idx) => {
    const day = idx + 1;
    const dateStr = `${month}-${String(day).padStart(2, "0")}`;
    return { day, dateStr, total: dailyTotalsMap.get(dateStr) ?? 0 };
  });

  const enrichedTxs = txs.map((tx) => ({
    ...tx,
    category: catMap.get(tx.category_id) ?? fallbackCat,
    pocket: null,
  }));

  return {
    success: true,
    data: {
      month,
      pocketFilter: "all",
      selectedPocket: null,
      selectedPocketSummary: null,
      pocketOverview: {
        month,
        totalIncome: 0,
        totalAllocated: 0,
        unassigned: 0,
        pocketSummaries: [],
        unassignedPocketSpent: totalAmount,
        unassignedPocketTxCount: txs.length,
        hasPreviousMonthAllocations: false,
      },
      hasPocketData: false,
      totalMonthSpending: totalAmount,
      totalAmount,
      avgPerDay,
      txCount: txs.length,
      zeroSpendCount: (logRes.data ?? []).length,
      daysElapsed,
      daysInMonth,
      categoryBreakdown,
      dailyTotals,
      transactions: enrichedTxs,
    },
  };
}
