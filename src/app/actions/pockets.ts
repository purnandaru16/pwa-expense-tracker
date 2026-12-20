"use server";

import { revalidatePath } from "next/cache";
import { isValidDateStr, isValidMonthStr, shiftMonth } from "@/lib/format";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type {
  ActionResult,
  BudgetPocket,
  BudgetPocketInput,
  Income,
  IncomeInput,
  PocketAllocation,
} from "@/lib/types";

function normalizePocket(row: Record<string, unknown>): BudgetPocket {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    icon: String(row.icon),
    color: String(row.color),
    rollover_enabled: Boolean(row.rollover_enabled),
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeIncome(row: Record<string, unknown>): Income {
  return {
    id: Number(row.id),
    user_id: String(row.user_id),
    amount: Number(row.amount),
    income_date: String(row.income_date),
    source: String(row.source),
    note: row.note === null || row.note === undefined ? null : String(row.note),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function normalizeAllocation(row: Record<string, unknown>): PocketAllocation {
  return {
    user_id: String(row.user_id),
    pocket_id: Number(row.pocket_id),
    budget_month: String(row.budget_month),
    allocated_amount: Number(row.allocated_amount),
    updated_at: String(row.updated_at),
  };
}

function validatePocketInput(input: BudgetPocketInput): string | null {
  const name = input.name.trim();
  if (!name || name.length > 50) {
    return "Nama kantong wajib diisi (maksimal 50 karakter).";
  }
  if (!input.icon.trim() || input.icon.length > 30) {
    return "Ikon kantong tidak valid.";
  }
  if (!/^#[0-9A-Fa-f]{6}$/.test(input.color)) {
    return "Warna kantong harus berupa kode hex.";
  }
  return null;
}

function validateIncomeInput(input: IncomeInput): string | null {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    return "Nominal pemasukan harus lebih dari Rp 0.";
  }
  if (!isValidDateStr(input.income_date)) {
    return "Format tanggal tidak valid.";
  }
  const source = input.source.trim();
  if (!source || source.length > 100) {
    return "Sumber pemasukan wajib diisi (maksimal 100 karakter).";
  }
  if (input.note && input.note.length > 255) {
    return "Catatan maksimal 255 karakter.";
  }
  return null;
}

export async function createPocket(
  input: BudgetPocketInput
): Promise<ActionResult<BudgetPocket>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validatePocketInput(input);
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

  const { count } = await supabase
    .from("budget_pockets")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const { data, error } = await supabase
    .from("budget_pockets")
    .insert({
      user_id: user.id,
      name: input.name.trim(),
      icon: input.icon.trim(),
      color: input.color,
      rollover_enabled: Boolean(input.rollover_enabled),
      is_active: true,
      sort_order: count ?? 0,
    })
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Gagal menambah kantong." };
  }

  revalidatePath("/");
  revalidatePath("/pockets");
  return {
    success: true,
    data: normalizePocket(data as Record<string, unknown>),
  };
}

export async function updatePocket(
  id: number,
  input: BudgetPocketInput
): Promise<ActionResult<BudgetPocket>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validatePocketInput(input);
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

  const { data, error } = await supabase
    .from("budget_pockets")
    .update({
      name: input.name.trim(),
      icon: input.icon.trim(),
      color: input.color,
      rollover_enabled: Boolean(input.rollover_enabled),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return { success: false, error: error?.message ?? "Gagal memperbarui kantong." };
  }

  revalidatePath("/");
  revalidatePath("/pockets");
  return {
    success: true,
    data: normalizePocket(data as Record<string, unknown>),
  };
}

export async function deletePocket(
  id: number
): Promise<ActionResult<{ archived: boolean }>> {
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

  const [txCountRes, allocCountRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("pocket_id", id),
    supabase
      .from("pocket_allocations")
      .select("pocket_id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("pocket_id", id),
  ]);

  const isReferenced =
    (txCountRes.count ?? 0) > 0 || (allocCountRes.count ?? 0) > 0;

  if (isReferenced) {
    const { error } = await supabase
      .from("budget_pockets")
      .update({ is_active: false })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }
  } else {
    const { error } = await supabase
      .from("budget_pockets")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return { success: false, error: error.message };
    }
  }

  revalidatePath("/");
  revalidatePath("/pockets");
  return { success: true, data: { archived: isReferenced } };
}

export async function upsertPocketAllocation(
  pocketId: number,
  budgetMonth: string,
  allocatedAmount: number
): Promise<ActionResult<PocketAllocation>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  if (!Number.isInteger(pocketId) || pocketId <= 0) {
    return { success: false, error: "Kantong tidak valid." };
  }
  if (!isValidMonthStr(budgetMonth)) {
    return { success: false, error: "Format bulan harus YYYY-MM." };
  }

  const safeAmount = Math.round(Number(allocatedAmount));
  if (!Number.isFinite(safeAmount) || safeAmount < 0) {
    return { success: false, error: "Alokasi tidak boleh negatif." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const { data, error } = await supabase
    .from("pocket_allocations")
    .upsert(
      {
        user_id: user.id,
        pocket_id: pocketId,
        budget_month: budgetMonth,
        allocated_amount: safeAmount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,pocket_id,budget_month" }
    )
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Gagal menyimpan alokasi kantong.",
    };
  }

  revalidatePath("/pockets");
  return {
    success: true,
    data: normalizeAllocation(data as Record<string, unknown>),
  };
}

export async function copyPreviousMonthAllocations(
  targetMonth: string
): Promise<ActionResult<PocketAllocation[]>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  if (!isValidMonthStr(targetMonth)) {
    return { success: false, error: "Format bulan harus YYYY-MM." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Sesi login telah berakhir." };
  }

  const prevMonth = shiftMonth(targetMonth, -1);

  const [prevRes, activePocketsRes] = await Promise.all([
    supabase
      .from("pocket_allocations")
      .select("pocket_id, allocated_amount")
      .eq("user_id", user.id)
      .eq("budget_month", prevMonth),
    supabase
      .from("budget_pockets")
      .select("id")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  if (prevRes.error || activePocketsRes.error) {
    return {
      success: false,
      error:
        prevRes.error?.message ??
        activePocketsRes.error?.message ??
        "Gagal membaca alokasi bulan lalu.",
    };
  }

  const activeIds = new Set(
    (activePocketsRes.data ?? []).map((p) => Number(p.id))
  );
  const nowIso = new Date().toISOString();
  const rowsToUpsert = (prevRes.data ?? [])
    .filter((row) => activeIds.has(Number(row.pocket_id)))
    .map((row) => ({
      user_id: user.id,
      pocket_id: Number(row.pocket_id),
      budget_month: targetMonth,
      allocated_amount: Number(row.allocated_amount),
      updated_at: nowIso,
    }));

  if (rowsToUpsert.length === 0) {
    return { success: true, data: [] };
  }

  const { data, error } = await supabase
    .from("pocket_allocations")
    .upsert(rowsToUpsert, { onConflict: "user_id,pocket_id,budget_month" })
    .select("*");

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/pockets");
  return {
    success: true,
    data: (data ?? []).map((r) =>
      normalizeAllocation(r as Record<string, unknown>)
    ),
  };
}

export async function addIncome(
  input: IncomeInput
): Promise<ActionResult<Income>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateIncomeInput(input);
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

  const { data, error } = await supabase
    .from("incomes")
    .insert({
      user_id: user.id,
      amount: Math.round(input.amount),
      income_date: input.income_date,
      source: input.source.trim(),
      note: input.note?.trim() || null,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Gagal menyimpan pemasukan.",
    };
  }

  revalidatePath("/pockets");
  return {
    success: true,
    data: normalizeIncome(data as Record<string, unknown>),
  };
}

export async function updateIncome(
  id: number,
  input: IncomeInput
): Promise<ActionResult<Income>> {
  if (!isSupabaseConfigured()) {
    return { success: false, error: "Mode demo lokal aktif." };
  }

  const validationError = validateIncomeInput(input);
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

  const { data, error } = await supabase
    .from("incomes")
    .update({
      amount: Math.round(input.amount),
      income_date: input.income_date,
      source: input.source.trim(),
      note: input.note?.trim() || null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return {
      success: false,
      error: error?.message ?? "Gagal memperbarui pemasukan.",
    };
  }

  revalidatePath("/pockets");
  return {
    success: true,
    data: normalizeIncome(data as Record<string, unknown>),
  };
}

export async function deleteIncome(id: number): Promise<ActionResult> {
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
    .from("incomes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/pockets");
  return { success: true };
}
