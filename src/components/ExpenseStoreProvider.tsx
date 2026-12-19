"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  createCategory as createCategoryAction,
  deleteCategory as deleteCategoryAction,
  updateCategory as updateCategoryAction,
} from "@/app/actions/categories";
import {
  markZeroSpend as markZeroSpendAction,
  unmarkZeroSpend as unmarkZeroSpendAction,
} from "@/app/actions/daily-logs";
import {
  addTransaction as addTransactionAction,
  deleteTransaction as deleteTransactionAction,
  updateTransaction as updateTransactionAction,
} from "@/app/actions/transactions";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { createDemoSeedData, DEMO_USER_ID } from "@/lib/demo-data";
import { formatRupiah, getDaysInMonth } from "@/lib/format";
import type {
  Category,
  CategoryBreakdownItem,
  CategoryInput,
  MonthlyReportData,
  Transaction,
  TransactionInput,
} from "@/lib/types";

const DEMO_STORAGE_KEY = "catatuang_demo_v1";

interface DemoStorageShape {
  categories: Category[];
  transactions: Transaction[];
  zeroSpendDates: string[];
  nextTxId: number;
  nextCatId: number;
}

interface ExpenseStoreContextValue {
  mode: "supabase" | "demo";
  userEmail: string | null;
  isReady: boolean;
  todayStr: string;
  activeMonth: string;
  setActiveMonth: (month: string) => void;
  categories: Category[];
  activeCategories: Category[];
  transactions: Transaction[];
  zeroSpendDates: string[];
  hasTodayTransaction: boolean;
  isTodayZeroSpend: boolean;
  isQuickAddOpen: boolean;
  editingTransaction: Transaction | null;
  openQuickAdd: (tx?: Transaction | null) => void;
  closeQuickAdd: () => void;
  getCategoryById: (id: number) => Category;
  buildMonthlyReport: (month: string) => MonthlyReportData;
  addTransaction: (input: TransactionInput) => Promise<boolean>;
  updateTransaction: (id: number, input: TransactionInput) => Promise<boolean>;
  deleteTransaction: (id: number) => Promise<boolean>;
  markZeroSpend: (date: string) => Promise<boolean>;
  unmarkZeroSpend: (date: string) => Promise<boolean>;
  createCategory: (input: CategoryInput) => Promise<boolean>;
  updateCategory: (id: number, input: CategoryInput) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;
  resetDemoData: () => void;
}

const ExpenseStoreContext = createContext<ExpenseStoreContextValue | null>(null);

interface ExpenseStoreProviderProps {
  mode: "supabase" | "demo";
  userEmail: string | null;
  todayStr: string;
  initialCategories: Category[];
  initialTransactions: Transaction[];
  initialZeroSpendDates: string[];
  children: React.ReactNode;
}

function readDemoStorage(): DemoStorageShape | null {
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoStorageShape>;
    if (
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.zeroSpendDates)
    ) {
      return null;
    }
    const maxTxId = parsed.transactions.reduce(
      (max, tx) => Math.max(max, Number(tx.id) || 0),
      0
    );
    const maxCatId = parsed.categories.reduce(
      (max, c) => Math.max(max, Number(c.id) || 0),
      6
    );
    return {
      categories: parsed.categories,
      transactions: parsed.transactions,
      zeroSpendDates: parsed.zeroSpendDates,
      nextTxId: Math.max(parsed.nextTxId ?? 1, maxTxId + 1),
      nextCatId: Math.max(parsed.nextCatId ?? 7, maxCatId + 1),
    };
  } catch {
    return null;
  }
}

function writeDemoStorage(payload: DemoStorageShape) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function ExpenseStoreProvider({
  mode,
  userEmail,
  todayStr,
  initialCategories,
  initialTransactions,
  initialZeroSpendDates,
  children,
}: ExpenseStoreProviderProps) {
  const router = useRouter();
  const [activeMonth, setActiveMonth] = useState(todayStr.slice(0, 7));
  const [categories, setCategories] = useState<Category[]>(
    mode === "supabase"
      ? initialCategories.length > 0
        ? initialCategories
        : DEFAULT_CATEGORIES
      : DEFAULT_CATEGORIES
  );
  const [transactions, setTransactions] = useState<Transaction[]>(
    mode === "supabase" ? initialTransactions : []
  );
  const [zeroSpendDates, setZeroSpendDates] = useState<string[]>(
    mode === "supabase" ? initialZeroSpendDates : []
  );
  const [isReady, setIsReady] = useState(mode === "supabase");
  const [nextTxId, setNextTxId] = useState(100);
  const [nextCatId, setNextCatId] = useState(10);

  // Global Quick Add Drawer state
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);

  // Sync server props in Supabase mode on router refresh
  useEffect(() => {
    if (mode !== "supabase") return;
    setCategories(
      initialCategories.length > 0 ? initialCategories : DEFAULT_CATEGORIES
    );
    setTransactions(initialTransactions);
    setZeroSpendDates(initialZeroSpendDates);
  }, [mode, initialCategories, initialTransactions, initialZeroSpendDates]);

  // Hydrate Local Demo Mode from localStorage after mount
  useEffect(() => {
    if (mode !== "demo") return;
    const saved = readDemoStorage();
    if (saved) {
      setCategories(saved.categories);
      setTransactions(saved.transactions);
      setZeroSpendDates(saved.zeroSpendDates);
      setNextTxId(saved.nextTxId);
      setNextCatId(saved.nextCatId);
    } else {
      const seed = createDemoSeedData();
      const maxTxId = seed.transactions.reduce(
        (max, tx) => Math.max(max, tx.id),
        0
      );
      const maxCatId = seed.categories.reduce(
        (max, c) => Math.max(max, c.id),
        6
      );
      setCategories(seed.categories);
      setTransactions(seed.transactions);
      setZeroSpendDates(seed.zeroSpendDates);
      setNextTxId(maxTxId + 1);
      setNextCatId(maxCatId + 1);
      writeDemoStorage({
        categories: seed.categories,
        transactions: seed.transactions,
        zeroSpendDates: seed.zeroSpendDates,
        nextTxId: maxTxId + 1,
        nextCatId: maxCatId + 1,
      });
    }
    setIsReady(true);
  }, [mode]);

  const persistDemo = useCallback(
    (
      nextCats: Category[],
      nextTxs: Transaction[],
      nextZeros: string[],
      txSeq: number,
      catSeq: number
    ) => {
      if (mode !== "demo") return;
      writeDemoStorage({
        categories: nextCats,
        transactions: nextTxs,
        zeroSpendDates: nextZeros,
        nextTxId: txSeq,
        nextCatId: catSeq,
      });
    },
    [mode]
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const fallbackCategory = useMemo<Category>(
    () =>
      activeCategories[activeCategories.length - 1] ??
      categories[categories.length - 1] ??
      DEFAULT_CATEGORIES[DEFAULT_CATEGORIES.length - 1],
    [activeCategories, categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<number, Category>();
    for (const c of categories) {
      map.set(c.id, c);
    }
    return map;
  }, [categories]);

  const getCategoryById = useCallback(
    (id: number): Category => categoryMap.get(id) ?? fallbackCategory,
    [categoryMap, fallbackCategory]
  );

  const hasTodayTransaction = useMemo(
    () => transactions.some((tx) => tx.transaction_date === todayStr),
    [transactions, todayStr]
  );

  const isTodayZeroSpend = useMemo(
    () => zeroSpendDates.includes(todayStr),
    [zeroSpendDates, todayStr]
  );

  const openQuickAdd = useCallback((tx?: Transaction | null) => {
    setEditingTransaction(tx ?? null);
    setIsQuickAddOpen(true);
  }, []);

  const closeQuickAdd = useCallback(() => {
    setIsQuickAddOpen(false);
    setEditingTransaction(null);
  }, []);

  const buildMonthlyReport = useCallback(
    (month: string): MonthlyReportData => {
      const monthTxs = transactions
        .filter((tx) => tx.transaction_date.startsWith(month))
        .sort(
          (a, b) =>
            b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
        );

      const totalAmount = monthTxs.reduce((sum, tx) => sum + tx.amount, 0);
      const daysInMonth = getDaysInMonth(month);
      const currentMonth = todayStr.slice(0, 7);
      const daysElapsed =
        month === currentMonth ? Number(todayStr.slice(8, 10)) : daysInMonth;
      const avgPerDay = daysElapsed > 0 ? totalAmount / daysElapsed : 0;
      const zeroSpendCount = zeroSpendDates.filter((d) =>
        d.startsWith(month)
      ).length;

      const breakdownMap = new Map<
        number,
        { category: Category; total: number; count: number }
      >();
      for (const tx of monthTxs) {
        const category = getCategoryById(tx.category_id);
        const prev = breakdownMap.get(category.id) ?? {
          category,
          total: 0,
          count: 0,
        };
        prev.total += tx.amount;
        prev.count += 1;
        breakdownMap.set(category.id, prev);
      }

      const categoryBreakdown: CategoryBreakdownItem[] = Array.from(
        breakdownMap.values()
      )
        .map((item) => ({
          ...item,
          percentage: totalAmount > 0 ? (item.total / totalAmount) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total);

      const dailyMap = new Map<string, number>();
      for (const tx of monthTxs) {
        dailyMap.set(
          tx.transaction_date,
          (dailyMap.get(tx.transaction_date) ?? 0) + tx.amount
        );
      }

      const dailyTotals = Array.from({ length: daysInMonth }, (_, idx) => {
        const day = idx + 1;
        const dateStr = `${month}-${String(day).padStart(2, "0")}`;
        return { day, dateStr, total: dailyMap.get(dateStr) ?? 0 };
      });

      const enriched = monthTxs.map((tx) => ({
        ...tx,
        category: getCategoryById(tx.category_id),
      }));

      return {
        month,
        totalAmount,
        avgPerDay,
        txCount: monthTxs.length,
        zeroSpendCount,
        daysElapsed,
        daysInMonth,
        categoryBreakdown,
        dailyTotals,
        transactions: enriched,
      };
    },
    [transactions, zeroSpendDates, todayStr, getCategoryById]
  );

  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error("Masukkan nominal lebih dari Rp 0");
        return false;
      }

      const note = input.note?.trim() || null;
      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const newTx: Transaction = {
          id: nextTxId,
          user_id: DEMO_USER_ID,
          category_id: input.category_id,
          amount,
          transaction_date: input.transaction_date,
          note,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const updatedTxs = [newTx, ...transactions].sort(
          (a, b) =>
            b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
        );
        const updatedZeros = zeroSpendDates.filter(
          (d) => d !== input.transaction_date
        );
        const updatedNextTxId = nextTxId + 1;
        setTransactions(updatedTxs);
        setZeroSpendDates(updatedZeros);
        setNextTxId(updatedNextTxId);
        setActiveMonth(input.transaction_date.slice(0, 7));
        persistDemo(
          categories,
          updatedTxs,
          updatedZeros,
          updatedNextTxId,
          nextCatId
        );
        toast.success(`Tersimpan • ${formatRupiah(amount)}`);
        return true;
      }

      const res = await addTransactionAction({
        category_id: input.category_id,
        amount,
        transaction_date: input.transaction_date,
        note,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? "Gagal menyimpan transaksi");
        return false;
      }

      setTransactions((prev) =>
        [res.data!, ...prev].sort(
          (a, b) =>
            b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
        )
      );
      setZeroSpendDates((prev) =>
        prev.filter((d) => d !== input.transaction_date)
      );
      setActiveMonth(input.transaction_date.slice(0, 7));
      toast.success(`Tersimpan • ${formatRupiah(amount)}`);
      router.refresh();
      return true;
    },
    [mode, nextTxId, transactions, zeroSpendDates, categories, nextCatId, persistDemo, router]
  );

  const updateTransaction = useCallback(
    async (id: number, input: TransactionInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error("Masukkan nominal lebih dari Rp 0");
        return false;
      }

      const note = input.note?.trim() || null;
      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const updatedTxs = transactions
          .map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  category_id: input.category_id,
                  amount,
                  transaction_date: input.transaction_date,
                  note,
                  updated_at: nowIso,
                }
              : tx
          )
          .sort(
            (a, b) =>
              b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
          );
        const updatedZeros = zeroSpendDates.filter(
          (d) => d !== input.transaction_date
        );
        setTransactions(updatedTxs);
        setZeroSpendDates(updatedZeros);
        setActiveMonth(input.transaction_date.slice(0, 7));
        persistDemo(categories, updatedTxs, updatedZeros, nextTxId, nextCatId);
        toast.success("Perubahan disimpan");
        return true;
      }

      const res = await updateTransactionAction(id, {
        category_id: input.category_id,
        amount,
        transaction_date: input.transaction_date,
        note,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? "Gagal memperbarui transaksi");
        return false;
      }

      setTransactions((prev) =>
        prev
          .map((tx) => (tx.id === id ? res.data! : tx))
          .sort(
            (a, b) =>
              b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
          )
      );
      setZeroSpendDates((prev) =>
        prev.filter((d) => d !== input.transaction_date)
      );
      setActiveMonth(input.transaction_date.slice(0, 7));
      toast.success("Perubahan disimpan");
      router.refresh();
      return true;
    },
    [mode, transactions, zeroSpendDates, categories, nextTxId, nextCatId, persistDemo, router]
  );

  const deleteTransaction = useCallback(
    async (id: number): Promise<boolean> => {
      if (mode === "demo") {
        const updatedTxs = transactions.filter((tx) => tx.id !== id);
        setTransactions(updatedTxs);
        persistDemo(categories, updatedTxs, zeroSpendDates, nextTxId, nextCatId);
        toast.success("Transaksi dihapus");
        return true;
      }

      const res = await deleteTransactionAction(id);
      if (!res.success) {
        toast.error(res.error ?? "Gagal menghapus transaksi");
        return false;
      }

      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      toast.success("Transaksi dihapus");
      router.refresh();
      return true;
    },
    [mode, transactions, categories, zeroSpendDates, nextTxId, nextCatId, persistDemo, router]
  );

  const markZeroSpend = useCallback(
    async (date: string): Promise<boolean> => {
      if (mode === "demo") {
        const updatedZeros = zeroSpendDates.includes(date)
          ? zeroSpendDates
          : [...zeroSpendDates, date];
        setZeroSpendDates(updatedZeros);
        persistDemo(categories, transactions, updatedZeros, nextTxId, nextCatId);
        toast.success("Ditandai tidak jajan • Reminder dilewati");
        return true;
      }

      const res = await markZeroSpendAction(date);
      if (!res.success) {
        toast.error(res.error ?? "Gagal menandai hari tidak jajan");
        return false;
      }

      setZeroSpendDates((prev) => (prev.includes(date) ? prev : [...prev, date]));
      toast.success("Ditandai tidak jajan • Reminder dilewati");
      router.refresh();
      return true;
    },
    [mode, zeroSpendDates, categories, transactions, nextTxId, nextCatId, persistDemo, router]
  );

  const unmarkZeroSpend = useCallback(
    async (date: string): Promise<boolean> => {
      if (mode === "demo") {
        const updatedZeros = zeroSpendDates.filter((d) => d !== date);
        setZeroSpendDates(updatedZeros);
        persistDemo(categories, transactions, updatedZeros, nextTxId, nextCatId);
        toast.success("Status Zero-Spend dibatalkan");
        return true;
      }

      const res = await unmarkZeroSpendAction(date);
      if (!res.success) {
        toast.error(res.error ?? "Gagal membatalkan status Zero-Spend");
        return false;
      }

      setZeroSpendDates((prev) => prev.filter((d) => d !== date));
      toast.success("Status Zero-Spend dibatalkan");
      router.refresh();
      return true;
    },
    [mode, zeroSpendDates, categories, transactions, nextTxId, nextCatId, persistDemo, router]
  );

  const createCategory = useCallback(
    async (input: CategoryInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error("Nama kategori wajib diisi");
        return false;
      }

      if (mode === "demo") {
        const newCat: Category = {
          id: nextCatId,
          user_id: DEMO_USER_ID,
          name,
          icon: input.icon,
          color: input.color,
          is_active: true,
        };
        const updatedCats = [...categories, newCat];
        const updatedNextCatId = nextCatId + 1;
        setCategories(updatedCats);
        setNextCatId(updatedNextCatId);
        persistDemo(
          updatedCats,
          transactions,
          zeroSpendDates,
          nextTxId,
          updatedNextCatId
        );
        toast.success(`Kategori "${name}" ditambahkan`);
        return true;
      }

      const res = await createCategoryAction({ ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Gagal menambah kategori");
        return false;
      }

      setCategories((prev) => [...prev, res.data!]);
      toast.success(`Kategori "${name}" ditambahkan`);
      router.refresh();
      return true;
    },
    [mode, nextCatId, categories, transactions, zeroSpendDates, nextTxId, persistDemo, router]
  );

  const updateCategory = useCallback(
    async (id: number, input: CategoryInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error("Nama kategori wajib diisi");
        return false;
      }

      if (mode === "demo") {
        const updatedCats = categories.map((c) =>
          c.id === id ? { ...c, name, icon: input.icon, color: input.color } : c
        );
        setCategories(updatedCats);
        persistDemo(updatedCats, transactions, zeroSpendDates, nextTxId, nextCatId);
        toast.success("Kategori diperbarui");
        return true;
      }

      const res = await updateCategoryAction(id, { ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? "Gagal memperbarui kategori");
        return false;
      }

      setCategories((prev) => prev.map((c) => (c.id === id ? res.data! : c)));
      toast.success("Kategori diperbarui");
      router.refresh();
      return true;
    },
    [mode, categories, transactions, zeroSpendDates, nextTxId, nextCatId, persistDemo, router]
  );

  const deleteCategory = useCallback(
    async (id: number): Promise<boolean> => {
      if (mode === "demo") {
        const isUsed = transactions.some((tx) => tx.category_id === id);
        const updatedCats = isUsed
          ? categories.map((c) =>
              c.id === id ? { ...c, is_active: false } : c
            )
          : categories.filter((c) => c.id !== id);
        setCategories(updatedCats);
        persistDemo(updatedCats, transactions, zeroSpendDates, nextTxId, nextCatId);
        toast.success(
          isUsed
            ? "Kategori dinonaktifkan (masih dipakai transaksi)"
            : "Kategori dihapus"
        );
        return true;
      }

      const res = await deleteCategoryAction(id);
      if (!res.success) {
        toast.error(res.error ?? "Gagal menghapus kategori");
        return false;
      }

      setCategories((prev) => {
        const isUsed = transactions.some((tx) => tx.category_id === id);
        return isUsed
          ? prev.map((c) => (c.id === id ? { ...c, is_active: false } : c))
          : prev.filter((c) => c.id !== id);
      });
      toast.success("Kategori dihapus");
      router.refresh();
      return true;
    },
    [mode, categories, transactions, zeroSpendDates, nextTxId, nextCatId, persistDemo, router]
  );

  const resetDemoData = useCallback(() => {
    if (mode !== "demo") return;
    const seed = createDemoSeedData();
    const maxTxId = seed.transactions.reduce((max, tx) => Math.max(max, tx.id), 0);
    const maxCatId = seed.categories.reduce((max, c) => Math.max(max, c.id), 6);
    setCategories(seed.categories);
    setTransactions(seed.transactions);
    setZeroSpendDates(seed.zeroSpendDates);
    setNextTxId(maxTxId + 1);
    setNextCatId(maxCatId + 1);
    setActiveMonth(todayStr.slice(0, 7));
    writeDemoStorage({
      categories: seed.categories,
      transactions: seed.transactions,
      zeroSpendDates: seed.zeroSpendDates,
      nextTxId: maxTxId + 1,
      nextCatId: maxCatId + 1,
    });
    toast.success("Data demo berhasil dikembalikan");
  }, [mode, todayStr]);

  const value = useMemo<ExpenseStoreContextValue>(
    () => ({
      mode,
      userEmail,
      isReady,
      todayStr,
      activeMonth,
      setActiveMonth,
      categories,
      activeCategories,
      transactions,
      zeroSpendDates,
      hasTodayTransaction,
      isTodayZeroSpend,
      isQuickAddOpen,
      editingTransaction,
      openQuickAdd,
      closeQuickAdd,
      getCategoryById,
      buildMonthlyReport,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      markZeroSpend,
      unmarkZeroSpend,
      createCategory,
      updateCategory,
      deleteCategory,
      resetDemoData,
    }),
    [
      mode,
      userEmail,
      isReady,
      todayStr,
      activeMonth,
      categories,
      activeCategories,
      transactions,
      zeroSpendDates,
      hasTodayTransaction,
      isTodayZeroSpend,
      isQuickAddOpen,
      editingTransaction,
      openQuickAdd,
      closeQuickAdd,
      getCategoryById,
      buildMonthlyReport,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      markZeroSpend,
      unmarkZeroSpend,
      createCategory,
      updateCategory,
      deleteCategory,
      resetDemoData,
    ]
  );

  return (
    <ExpenseStoreContext.Provider value={value}>
      {children}
    </ExpenseStoreContext.Provider>
  );
}

export function useExpenseStore(): ExpenseStoreContextValue {
  const ctx = useContext(ExpenseStoreContext);
  if (!ctx) {
    throw new Error("useExpenseStore must be used within ExpenseStoreProvider");
  }
  return ctx;
}
