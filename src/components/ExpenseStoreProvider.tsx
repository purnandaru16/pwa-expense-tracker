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
  addIncome as addIncomeAction,
  copyPreviousMonthAllocations as copyPrevAllocAction,
  createPocket as createPocketAction,
  deleteIncome as deleteIncomeAction,
  deletePocket as deletePocketAction,
  updateIncome as updateIncomeAction,
  updatePocket as updatePocketAction,
  upsertPocketAllocation as upsertPocketAllocationAction,
} from "@/app/actions/pockets";
import {
  addTransaction as addTransactionAction,
  deleteTransaction as deleteTransactionAction,
  updateTransaction as updateTransactionAction,
} from "@/app/actions/transactions";
import { useI18n } from "@/components/LanguageProvider";
import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { createDemoSeedData, DEMO_USER_ID } from "@/lib/demo-data";
import { formatRupiah, getDaysInMonth, shiftMonth } from "@/lib/format";
import type {
  BudgetPocket,
  BudgetPocketInput,
  Category,
  CategoryBreakdownItem,
  CategoryInput,
  Income,
  IncomeInput,
  MonthlyPocketOverview,
  MonthlyReportData,
  PocketAllocation,
  PocketMonthlySummary,
  ReportPocketFilter,
  Transaction,
  TransactionInput,
} from "@/lib/types";

const DEMO_STORAGE_KEY_V2 = "catatuang_demo_v2";
const DEMO_STORAGE_KEY_V1 = "catatuang_demo_v1";

interface DemoStorageShape {
  categories: Category[];
  pockets: BudgetPocket[];
  incomes: Income[];
  allocations: PocketAllocation[];
  transactions: Transaction[];
  zeroSpendDates: string[];
  nextTxId: number;
  nextCatId: number;
  nextPocketId: number;
  nextIncomeId: number;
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
  pockets: BudgetPocket[];
  activePockets: BudgetPocket[];
  incomes: Income[];
  allocations: PocketAllocation[];
  transactions: Transaction[];
  zeroSpendDates: string[];
  hasTodayTransaction: boolean;
  isTodayZeroSpend: boolean;
  isQuickAddOpen: boolean;
  editingTransaction: Transaction | null;
  defaultQuickAddPocketId: number | null;
  openQuickAdd: (tx?: Transaction | null, presetPocketId?: number | null) => void;
  closeQuickAdd: () => void;
  getCategoryById: (id: number) => Category;
  getPocketById: (id: number | null) => BudgetPocket | null;
  buildMonthlyReport: (
    month: string,
    pocketFilter?: ReportPocketFilter
  ) => MonthlyReportData;
  buildMonthlyPocketOverview: (
    month: string,
    options?: { includeArchivedWithTransactions?: boolean }
  ) => MonthlyPocketOverview;
  addTransaction: (input: TransactionInput) => Promise<boolean>;
  updateTransaction: (id: number, input: TransactionInput) => Promise<boolean>;
  deleteTransaction: (id: number) => Promise<boolean>;
  markZeroSpend: (date: string) => Promise<boolean>;
  unmarkZeroSpend: (date: string) => Promise<boolean>;
  createCategory: (input: CategoryInput) => Promise<boolean>;
  updateCategory: (id: number, input: CategoryInput) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;
  createPocket: (input: BudgetPocketInput) => Promise<boolean>;
  updatePocket: (id: number, input: BudgetPocketInput) => Promise<boolean>;
  deletePocket: (id: number) => Promise<boolean>;
  setPocketAllocation: (
    pocketId: number,
    budgetMonth: string,
    allocatedAmount: number
  ) => Promise<boolean>;
  copyPreviousMonthAllocations: (targetMonth: string) => Promise<boolean>;
  addIncome: (input: IncomeInput) => Promise<boolean>;
  updateIncome: (id: number, input: IncomeInput) => Promise<boolean>;
  deleteIncome: (id: number) => Promise<boolean>;
  resetDemoData: () => void;
}

const ExpenseStoreContext = createContext<ExpenseStoreContextValue | null>(null);

interface ExpenseStoreProviderProps {
  mode: "supabase" | "demo";
  userEmail: string | null;
  todayStr: string;
  initialCategories: Category[];
  initialPockets: BudgetPocket[];
  initialIncomes: Income[];
  initialAllocations: PocketAllocation[];
  initialTransactions: Transaction[];
  initialZeroSpendDates: string[];
  children: React.ReactNode;
}

function readDemoStorage(): DemoStorageShape | null {
  try {
    const rawV2 = window.localStorage.getItem(DEMO_STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<DemoStorageShape>;
      if (
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.zeroSpendDates)
      ) {
        const pockets = Array.isArray(parsed.pockets) ? parsed.pockets : [];
        const incomes = Array.isArray(parsed.incomes) ? parsed.incomes : [];
        const allocations = Array.isArray(parsed.allocations)
          ? parsed.allocations
          : [];
        const txs = parsed.transactions.map((tx) => ({
          ...tx,
          pocket_id:
            tx.pocket_id === null || tx.pocket_id === undefined
              ? null
              : Number(tx.pocket_id),
        }));
        return {
          categories: parsed.categories,
          pockets,
          incomes,
          allocations,
          transactions: txs,
          zeroSpendDates: parsed.zeroSpendDates,
          nextTxId: Math.max(
            parsed.nextTxId ?? 1,
            txs.reduce((m, tx) => Math.max(m, Number(tx.id) || 0), 0) + 1
          ),
          nextCatId: Math.max(
            parsed.nextCatId ?? 7,
            parsed.categories.reduce(
              (m, c) => Math.max(m, Number(c.id) || 0),
              6
            ) + 1
          ),
          nextPocketId: Math.max(
            parsed.nextPocketId ?? 1,
            pockets.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1
          ),
          nextIncomeId: Math.max(
            parsed.nextIncomeId ?? 1,
            incomes.reduce((m, inc) => Math.max(m, Number(inc.id) || 0), 0) + 1
          ),
        };
      }
    }

    // Migrate gracefully from v1 demo storage without wiping existing user transactions
    const rawV1 = window.localStorage.getItem(DEMO_STORAGE_KEY_V1);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as {
        categories?: Category[];
        transactions?: Array<Omit<Transaction, "pocket_id"> & { pocket_id?: number | null }>;
        zeroSpendDates?: string[];
        nextTxId?: number;
        nextCatId?: number;
      };
      if (
        Array.isArray(parsed.categories) &&
        Array.isArray(parsed.transactions) &&
        Array.isArray(parsed.zeroSpendDates)
      ) {
        const txs: Transaction[] = parsed.transactions.map((tx) => ({
          ...tx,
          pocket_id: tx.pocket_id ?? null,
        }));
        return {
          categories: parsed.categories,
          pockets: [],
          incomes: [],
          allocations: [],
          transactions: txs,
          zeroSpendDates: parsed.zeroSpendDates,
          nextTxId: Math.max(
            parsed.nextTxId ?? 1,
            txs.reduce((m, tx) => Math.max(m, Number(tx.id) || 0), 0) + 1
          ),
          nextCatId: Math.max(
            parsed.nextCatId ?? 7,
            parsed.categories.reduce(
              (m, c) => Math.max(m, Number(c.id) || 0),
              6
            ) + 1
          ),
          nextPocketId: 1,
          nextIncomeId: 1,
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeDemoStorage(payload: DemoStorageShape) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY_V2, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function ExpenseStoreProvider({
  mode,
  userEmail,
  todayStr,
  initialCategories,
  initialPockets,
  initialIncomes,
  initialAllocations,
  initialTransactions,
  initialZeroSpendDates,
  children,
}: ExpenseStoreProviderProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [activeMonth, setActiveMonth] = useState(todayStr.slice(0, 7));
  const [categories, setCategories] = useState<Category[]>(
    mode === "supabase"
      ? initialCategories.length > 0
        ? initialCategories
        : DEFAULT_CATEGORIES
      : DEFAULT_CATEGORIES
  );
  const [pockets, setPockets] = useState<BudgetPocket[]>(
    mode === "supabase" ? initialPockets : []
  );
  const [incomes, setIncomes] = useState<Income[]>(
    mode === "supabase" ? initialIncomes : []
  );
  const [allocations, setAllocations] = useState<PocketAllocation[]>(
    mode === "supabase" ? initialAllocations : []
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
  const [nextPocketId, setNextPocketId] = useState(10);
  const [nextIncomeId, setNextIncomeId] = useState(10);

  // Global Quick Add Drawer state
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [defaultQuickAddPocketId, setDefaultQuickAddPocketId] = useState<
    number | null
  >(null);

  // Sync server props in Supabase mode on router refresh
  useEffect(() => {
    if (mode !== "supabase") return;
    setCategories(
      initialCategories.length > 0 ? initialCategories : DEFAULT_CATEGORIES
    );
    setPockets(initialPockets);
    setIncomes(initialIncomes);
    setAllocations(initialAllocations);
    setTransactions(initialTransactions);
    setZeroSpendDates(initialZeroSpendDates);
  }, [
    mode,
    initialCategories,
    initialPockets,
    initialIncomes,
    initialAllocations,
    initialTransactions,
    initialZeroSpendDates,
  ]);

  // Hydrate Local Demo Mode from localStorage after mount
  useEffect(() => {
    if (mode !== "demo") return;
    const saved = readDemoStorage();
    if (saved) {
      setCategories(saved.categories);
      setPockets(saved.pockets);
      setIncomes(saved.incomes);
      setAllocations(saved.allocations);
      setTransactions(saved.transactions);
      setZeroSpendDates(saved.zeroSpendDates);
      setNextTxId(saved.nextTxId);
      setNextCatId(saved.nextCatId);
      setNextPocketId(saved.nextPocketId);
      setNextIncomeId(saved.nextIncomeId);
      writeDemoStorage(saved);
    } else {
      const seed = createDemoSeedData();
      const txSeq =
        seed.transactions.reduce((m, tx) => Math.max(m, tx.id), 0) + 1;
      const catSeq =
        seed.categories.reduce((m, c) => Math.max(m, c.id), 6) + 1;
      const pocketSeq =
        seed.pockets.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      const incomeSeq =
        seed.incomes.reduce((m, inc) => Math.max(m, inc.id), 0) + 1;
      const snapshot: DemoStorageShape = {
        categories: seed.categories,
        pockets: seed.pockets,
        incomes: seed.incomes,
        allocations: seed.allocations,
        transactions: seed.transactions,
        zeroSpendDates: seed.zeroSpendDates,
        nextTxId: txSeq,
        nextCatId: catSeq,
        nextPocketId: pocketSeq,
        nextIncomeId: incomeSeq,
      };
      setCategories(snapshot.categories);
      setPockets(snapshot.pockets);
      setIncomes(snapshot.incomes);
      setAllocations(snapshot.allocations);
      setTransactions(snapshot.transactions);
      setZeroSpendDates(snapshot.zeroSpendDates);
      setNextTxId(txSeq);
      setNextCatId(catSeq);
      setNextPocketId(pocketSeq);
      setNextIncomeId(incomeSeq);
      writeDemoStorage(snapshot);
    }
    setIsReady(true);
  }, [mode]);

  const persistDemo = useCallback(
    (overrides?: Partial<DemoStorageShape>) => {
      if (mode !== "demo") return;
      writeDemoStorage({
        categories: overrides?.categories ?? categories,
        pockets: overrides?.pockets ?? pockets,
        incomes: overrides?.incomes ?? incomes,
        allocations: overrides?.allocations ?? allocations,
        transactions: overrides?.transactions ?? transactions,
        zeroSpendDates: overrides?.zeroSpendDates ?? zeroSpendDates,
        nextTxId: overrides?.nextTxId ?? nextTxId,
        nextCatId: overrides?.nextCatId ?? nextCatId,
        nextPocketId: overrides?.nextPocketId ?? nextPocketId,
        nextIncomeId: overrides?.nextIncomeId ?? nextIncomeId,
      });
    },
    [
      mode,
      categories,
      pockets,
      incomes,
      allocations,
      transactions,
      zeroSpendDates,
      nextTxId,
      nextCatId,
      nextPocketId,
      nextIncomeId,
    ]
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const activePockets = useMemo(
    () =>
      pockets
        .filter((p) => p.is_active)
        .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id),
    [pockets]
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

  const pocketMap = useMemo(() => {
    const map = new Map<number, BudgetPocket>();
    for (const p of pockets) {
      map.set(p.id, p);
    }
    return map;
  }, [pockets]);

  const getCategoryById = useCallback(
    (id: number): Category => categoryMap.get(id) ?? fallbackCategory,
    [categoryMap, fallbackCategory]
  );

  const getPocketById = useCallback(
    (id: number | null): BudgetPocket | null =>
      id === null ? null : pocketMap.get(id) ?? null,
    [pocketMap]
  );

  const hasTodayTransaction = useMemo(
    () => transactions.some((tx) => tx.transaction_date === todayStr),
    [transactions, todayStr]
  );

  const isTodayZeroSpend = useMemo(
    () => zeroSpendDates.includes(todayStr),
    [zeroSpendDates, todayStr]
  );

  const openQuickAdd = useCallback(
    (tx?: Transaction | null, presetPocketId?: number | null) => {
      setEditingTransaction(tx ?? null);
      setDefaultQuickAddPocketId(tx ? tx.pocket_id : presetPocketId ?? null);
      setIsQuickAddOpen(true);
    },
    []
  );

  const closeQuickAdd = useCallback(() => {
    setIsQuickAddOpen(false);
    setEditingTransaction(null);
    setDefaultQuickAddPocketId(null);
  }, []);

  const buildMonthlyPocketOverview = useCallback(
    (
      month: string,
      options?: { includeArchivedWithTransactions?: boolean }
    ): MonthlyPocketOverview => {
      const includeArchived = Boolean(options?.includeArchivedWithTransactions);
      const monthStart = `${month}-01`;
      const prevMonth = shiftMonth(month, -1);

      const totalIncome = incomes
        .filter((inc) => inc.income_date.startsWith(month))
        .reduce((sum, inc) => sum + inc.amount, 0);

      const activeIds = new Set(activePockets.map((p) => p.id));

      const monthAllocMap = new Map<number, number>();
      const prevAllocAllMap = new Map<number, number>();
      let hasPreviousMonthAllocations = false;

      for (const alloc of allocations) {
        if (!pocketMap.has(alloc.pocket_id)) continue;
        if (alloc.budget_month === month) {
          monthAllocMap.set(alloc.pocket_id, alloc.allocated_amount);
        }
        if (alloc.budget_month < month) {
          prevAllocAllMap.set(
            alloc.pocket_id,
            (prevAllocAllMap.get(alloc.pocket_id) ?? 0) + alloc.allocated_amount
          );
        }
        if (
          alloc.budget_month === prevMonth &&
          activeIds.has(alloc.pocket_id) &&
          alloc.allocated_amount > 0
        ) {
          hasPreviousMonthAllocations = true;
        }
      }

      const monthSpentMap = new Map<number, { total: number; count: number }>();
      const prevSpentAllMap = new Map<number, number>();
      let unassignedPocketSpent = 0;
      let unassignedPocketTxCount = 0;

      for (const tx of transactions) {
        if (tx.transaction_date.startsWith(month)) {
          if (tx.pocket_id !== null && pocketMap.has(tx.pocket_id)) {
            const cur = monthSpentMap.get(tx.pocket_id) ?? {
              total: 0,
              count: 0,
            };
            cur.total += tx.amount;
            cur.count += 1;
            monthSpentMap.set(tx.pocket_id, cur);
          } else {
            unassignedPocketSpent += tx.amount;
            unassignedPocketTxCount += 1;
          }
        } else if (
          tx.transaction_date < monthStart &&
          tx.pocket_id !== null &&
          pocketMap.has(tx.pocket_id)
        ) {
          prevSpentAllMap.set(
            tx.pocket_id,
            (prevSpentAllMap.get(tx.pocket_id) ?? 0) + tx.amount
          );
        }
      }

      const visiblePockets = includeArchived
        ? pockets
            .filter(
              (p) => p.is_active || (monthSpentMap.get(p.id)?.count ?? 0) > 0
            )
            .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
        : activePockets;
      const visibleIds = new Set(visiblePockets.map((p) => p.id));

      for (const [pocketId, spentInfo] of monthSpentMap.entries()) {
        if (!visibleIds.has(pocketId)) {
          unassignedPocketSpent += spentInfo.total;
          unassignedPocketTxCount += spentInfo.count;
        }
      }

      let totalAllocated = 0;
      const pocketSummaries: PocketMonthlySummary[] = visiblePockets.map(
        (pocket) => {
          const allocated = monthAllocMap.get(pocket.id) ?? 0;
          totalAllocated += allocated;
          const spentInfo = monthSpentMap.get(pocket.id) ?? {
            total: 0,
            count: 0,
          };
          const carryOver = pocket.rollover_enabled
            ? (prevAllocAllMap.get(pocket.id) ?? 0) -
              (prevSpentAllMap.get(pocket.id) ?? 0)
            : 0;
          const available = allocated + carryOver;
          const remaining = available - spentInfo.total;
          const percentage =
            available > 0
              ? (spentInfo.total / available) * 100
              : spentInfo.total > 0
              ? 100
              : 0;

          return {
            pocket,
            allocated,
            carryOver,
            available,
            spent: spentInfo.total,
            remaining,
            percentage,
            txCount: spentInfo.count,
          };
        }
      );

      return {
        month,
        totalIncome,
        totalAllocated,
        unassigned: totalIncome - totalAllocated,
        pocketSummaries,
        unassignedPocketSpent,
        unassignedPocketTxCount,
        hasPreviousMonthAllocations,
      };
    },
    [incomes, allocations, transactions, activePockets, pockets, pocketMap]
  );

  const buildMonthlyReport = useCallback(
    (
      month: string,
      pocketFilter: ReportPocketFilter = "all"
    ): MonthlyReportData => {
      const pocketOverview = buildMonthlyPocketOverview(month, {
        includeArchivedWithTransactions: true,
      });
      const visiblePocketIds = new Set(
        pocketOverview.pocketSummaries.map((s) => s.pocket.id)
      );
      const allMonthTxs = transactions
        .filter((tx) => tx.transaction_date.startsWith(month))
        .sort(
          (a, b) =>
            b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
        );

      const totalMonthSpending = allMonthTxs.reduce(
        (sum, tx) => sum + tx.amount,
        0
      );

      const monthTxs =
        pocketFilter === "all"
          ? allMonthTxs
          : pocketFilter === "unassigned"
          ? allMonthTxs.filter(
              (tx) =>
                tx.pocket_id === null || !visiblePocketIds.has(tx.pocket_id)
            )
          : allMonthTxs.filter((tx) => tx.pocket_id === pocketFilter);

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
        pocket: getPocketById(tx.pocket_id),
      }));

      const selectedPocket =
        typeof pocketFilter === "number" ? getPocketById(pocketFilter) : null;
      const selectedPocketSummary =
        typeof pocketFilter === "number"
          ? pocketOverview.pocketSummaries.find(
              (s) => s.pocket.id === pocketFilter
            ) ?? null
          : null;
      const hasPocketData =
        pocketOverview.pocketSummaries.length > 0 ||
        pocketOverview.totalIncome > 0;

      return {
        month,
        pocketFilter,
        selectedPocket,
        selectedPocketSummary,
        pocketOverview,
        hasPocketData,
        totalMonthSpending,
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
    [
      buildMonthlyPocketOverview,
      transactions,
      zeroSpendDates,
      todayStr,
      getCategoryById,
      getPocketById,
    ]
  );

  // ==================== TRANSACTIONS ====================
  const addTransaction = useCallback(
    async (input: TransactionInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error(t.toasts.amountRequired);
        return false;
      }

      const note = input.note?.trim() || null;
      const pocketId =
        input.pocket_id === null || input.pocket_id === undefined
          ? null
          : input.pocket_id;

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const newTx: Transaction = {
          id: nextTxId,
          user_id: DEMO_USER_ID,
          category_id: input.category_id,
          pocket_id: pocketId,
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
        persistDemo({
          transactions: updatedTxs,
          zeroSpendDates: updatedZeros,
          nextTxId: updatedNextTxId,
        });
        toast.success(t.toasts.txSaved(formatRupiah(amount)));
        return true;
      }

      const res = await addTransactionAction({
        category_id: input.category_id,
        pocket_id: pocketId,
        amount,
        transaction_date: input.transaction_date,
        note,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.txSaveFailed);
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
      toast.success(t.toasts.txSaved(formatRupiah(amount)));
      router.refresh();
      return true;
    },
    [mode, nextTxId, transactions, zeroSpendDates, persistDemo, router, t.toasts]
  );

  const updateTransaction = useCallback(
    async (id: number, input: TransactionInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error(t.toasts.amountRequired);
        return false;
      }

      const note = input.note?.trim() || null;
      const pocketId =
        input.pocket_id === null || input.pocket_id === undefined
          ? null
          : input.pocket_id;

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const updatedTxs = transactions
          .map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  category_id: input.category_id,
                  pocket_id: pocketId,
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
        persistDemo({
          transactions: updatedTxs,
          zeroSpendDates: updatedZeros,
        });
        toast.success(t.toasts.txUpdated);
        return true;
      }

      const res = await updateTransactionAction(id, {
        category_id: input.category_id,
        pocket_id: pocketId,
        amount,
        transaction_date: input.transaction_date,
        note,
      });

      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.txUpdateFailed);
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
      toast.success(t.toasts.txUpdated);
      router.refresh();
      return true;
    },
    [mode, transactions, zeroSpendDates, persistDemo, router, t.toasts]
  );

  const deleteTransaction = useCallback(
    async (id: number): Promise<boolean> => {
      if (mode === "demo") {
        const updatedTxs = transactions.filter((tx) => tx.id !== id);
        setTransactions(updatedTxs);
        persistDemo({ transactions: updatedTxs });
        toast.success(t.toasts.txDeleted);
        return true;
      }

      const res = await deleteTransactionAction(id);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.txDeleteFailed);
        return false;
      }

      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      toast.success(t.toasts.txDeleted);
      router.refresh();
      return true;
    },
    [mode, transactions, persistDemo, router, t.toasts]
  );

  // ==================== ZERO-SPEND ====================
  const markZeroSpend = useCallback(
    async (date: string): Promise<boolean> => {
      if (mode === "demo") {
        const updatedZeros = zeroSpendDates.includes(date)
          ? zeroSpendDates
          : [...zeroSpendDates, date];
        setZeroSpendDates(updatedZeros);
        persistDemo({ zeroSpendDates: updatedZeros });
        toast.success(t.toasts.zeroSpendMarked);
        return true;
      }

      const res = await markZeroSpendAction(date);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.zeroSpendMarkFailed);
        return false;
      }

      setZeroSpendDates((prev) => (prev.includes(date) ? prev : [...prev, date]));
      toast.success(t.toasts.zeroSpendMarked);
      router.refresh();
      return true;
    },
    [mode, zeroSpendDates, persistDemo, router, t.toasts]
  );

  const unmarkZeroSpend = useCallback(
    async (date: string): Promise<boolean> => {
      if (mode === "demo") {
        const updatedZeros = zeroSpendDates.filter((d) => d !== date);
        setZeroSpendDates(updatedZeros);
        persistDemo({ zeroSpendDates: updatedZeros });
        toast.success(t.toasts.zeroSpendUnmarked);
        return true;
      }

      const res = await unmarkZeroSpendAction(date);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.zeroSpendUnmarkFailed);
        return false;
      }

      setZeroSpendDates((prev) => prev.filter((d) => d !== date));
      toast.success(t.toasts.zeroSpendUnmarked);
      router.refresh();
      return true;
    },
    [mode, zeroSpendDates, persistDemo, router, t.toasts]
  );

  // ==================== CATEGORIES ====================
  const createCategory = useCallback(
    async (input: CategoryInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error(t.toasts.catNameRequired);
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
        persistDemo({ categories: updatedCats, nextCatId: updatedNextCatId });
        toast.success(t.toasts.catCreated(name));
        return true;
      }

      const res = await createCategoryAction({ ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.catCreateFailed);
        return false;
      }

      setCategories((prev) => [...prev, res.data!]);
      toast.success(t.toasts.catCreated(name));
      router.refresh();
      return true;
    },
    [mode, nextCatId, categories, persistDemo, router, t.toasts]
  );

  const updateCategory = useCallback(
    async (id: number, input: CategoryInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error(t.toasts.catNameRequired);
        return false;
      }

      if (mode === "demo") {
        const updatedCats = categories.map((c) =>
          c.id === id ? { ...c, name, icon: input.icon, color: input.color } : c
        );
        setCategories(updatedCats);
        persistDemo({ categories: updatedCats });
        toast.success(t.toasts.catUpdated);
        return true;
      }

      const res = await updateCategoryAction(id, { ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.catUpdateFailed);
        return false;
      }

      setCategories((prev) => prev.map((c) => (c.id === id ? res.data! : c)));
      toast.success(t.toasts.catUpdated);
      router.refresh();
      return true;
    },
    [mode, categories, persistDemo, router, t.toasts]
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
        persistDemo({ categories: updatedCats });
        toast.success(isUsed ? t.toasts.catDeactivated : t.toasts.catDeleted);
        return true;
      }

      const res = await deleteCategoryAction(id);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.catDeleteFailed);
        return false;
      }

      setCategories((prev) => {
        const isUsed = transactions.some((tx) => tx.category_id === id);
        return isUsed
          ? prev.map((c) => (c.id === id ? { ...c, is_active: false } : c))
          : prev.filter((c) => c.id !== id);
      });
      toast.success(t.toasts.catDeleted);
      router.refresh();
      return true;
    },
    [mode, categories, transactions, persistDemo, router, t.toasts]
  );

  // ==================== BUDGET POCKETS ====================
  const createPocket = useCallback(
    async (input: BudgetPocketInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error(t.toasts.pocketNameRequired);
        return false;
      }

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const newPocket: BudgetPocket = {
          id: nextPocketId,
          user_id: DEMO_USER_ID,
          name,
          icon: input.icon,
          color: input.color,
          rollover_enabled: Boolean(input.rollover_enabled),
          is_active: true,
          sort_order: pockets.length,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const updatedPockets = [...pockets, newPocket];
        const updatedNextPocketId = nextPocketId + 1;
        setPockets(updatedPockets);
        setNextPocketId(updatedNextPocketId);
        persistDemo({
          pockets: updatedPockets,
          nextPocketId: updatedNextPocketId,
        });
        toast.success(t.toasts.pocketCreated(name));
        return true;
      }

      const res = await createPocketAction({ ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.pocketCreateFailed);
        return false;
      }

      setPockets((prev) => [...prev, res.data!]);
      toast.success(t.toasts.pocketCreated(name));
      router.refresh();
      return true;
    },
    [mode, nextPocketId, pockets, persistDemo, router, t.toasts]
  );

  const updatePocket = useCallback(
    async (id: number, input: BudgetPocketInput): Promise<boolean> => {
      const name = input.name.trim();
      if (!name) {
        toast.error(t.toasts.pocketNameRequired);
        return false;
      }

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const updatedPockets = pockets.map((p) =>
          p.id === id
            ? {
                ...p,
                name,
                icon: input.icon,
                color: input.color,
                rollover_enabled: Boolean(input.rollover_enabled),
                updated_at: nowIso,
              }
            : p
        );
        setPockets(updatedPockets);
        persistDemo({ pockets: updatedPockets });
        toast.success(t.toasts.pocketUpdated);
        return true;
      }

      const res = await updatePocketAction(id, { ...input, name });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.pocketUpdateFailed);
        return false;
      }

      setPockets((prev) => prev.map((p) => (p.id === id ? res.data! : p)));
      toast.success(t.toasts.pocketUpdated);
      router.refresh();
      return true;
    },
    [mode, pockets, persistDemo, router, t.toasts]
  );

  const deletePocket = useCallback(
    async (id: number): Promise<boolean> => {
      if (mode === "demo") {
        const isReferenced = transactions.some((tx) => tx.pocket_id === id);
        const updatedPockets = isReferenced
          ? pockets.map((p) =>
              p.id === id ? { ...p, is_active: false } : p
            )
          : pockets.filter((p) => p.id !== id);
        const updatedAllocations = isReferenced
          ? allocations
          : allocations.filter((a) => a.pocket_id !== id);
        setPockets(updatedPockets);
        if (!isReferenced) {
          setAllocations(updatedAllocations);
        }
        persistDemo({
          pockets: updatedPockets,
          allocations: updatedAllocations,
        });
        toast.success(
          isReferenced ? t.toasts.pocketArchived : t.toasts.pocketDeleted
        );
        return true;
      }

      const res = await deletePocketAction(id);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.pocketDeleteFailed);
        return false;
      }

      const archived = Boolean(res.data?.archived);
      setPockets((prev) =>
        archived
          ? prev.map((p) => (p.id === id ? { ...p, is_active: false } : p))
          : prev.filter((p) => p.id !== id)
      );
      if (!archived) {
        setAllocations((prev) => prev.filter((a) => a.pocket_id !== id));
      }
      toast.success(archived ? t.toasts.pocketArchived : t.toasts.pocketDeleted);
      router.refresh();
      return true;
    },
    [mode, pockets, transactions, allocations, persistDemo, router, t.toasts]
  );

  // ==================== ALLOCATIONS ====================
  const setPocketAllocation = useCallback(
    async (
      pocketId: number,
      budgetMonth: string,
      allocatedAmount: number
    ): Promise<boolean> => {
      const safeAmount = Math.max(0, Math.round(allocatedAmount));

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const exists = allocations.some(
          (a) => a.pocket_id === pocketId && a.budget_month === budgetMonth
        );
        const updatedAllocations = exists
          ? allocations.map((a) =>
              a.pocket_id === pocketId && a.budget_month === budgetMonth
                ? { ...a, allocated_amount: safeAmount, updated_at: nowIso }
                : a
            )
          : [
              ...allocations,
              {
                user_id: DEMO_USER_ID,
                pocket_id: pocketId,
                budget_month: budgetMonth,
                allocated_amount: safeAmount,
                updated_at: nowIso,
              },
            ];
        setAllocations(updatedAllocations);
        persistDemo({ allocations: updatedAllocations });
        toast.success(t.toasts.allocationSaved);
        return true;
      }

      const res = await upsertPocketAllocationAction(
        pocketId,
        budgetMonth,
        safeAmount
      );
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.allocationSaveFailed);
        return false;
      }

      setAllocations((prev) => {
        const exists = prev.some(
          (a) => a.pocket_id === pocketId && a.budget_month === budgetMonth
        );
        return exists
          ? prev.map((a) =>
              a.pocket_id === pocketId && a.budget_month === budgetMonth
                ? res.data!
                : a
            )
          : [...prev, res.data!];
      });
      toast.success(t.toasts.allocationSaved);
      router.refresh();
      return true;
    },
    [mode, allocations, persistDemo, router, t.toasts]
  );

  const copyPreviousMonthAllocations = useCallback(
    async (targetMonth: string): Promise<boolean> => {
      const prevMonth = shiftMonth(targetMonth, -1);

      if (mode === "demo") {
        const activeIds = new Set(activePockets.map((p) => p.id));
        const prevRows = allocations.filter(
          (a) => a.budget_month === prevMonth && activeIds.has(a.pocket_id)
        );
        if (prevRows.length === 0) {
          toast.error(t.toasts.allocationsCopyEmpty);
          return false;
        }
        const nowIso = new Date().toISOString();
        const nextMap = new Map<string, PocketAllocation>();
        for (const a of allocations) {
          nextMap.set(`${a.pocket_id}:${a.budget_month}`, a);
        }
        for (const row of prevRows) {
          nextMap.set(`${row.pocket_id}:${targetMonth}`, {
            user_id: DEMO_USER_ID,
            pocket_id: row.pocket_id,
            budget_month: targetMonth,
            allocated_amount: row.allocated_amount,
            updated_at: nowIso,
          });
        }
        const updatedAllocations = Array.from(nextMap.values());
        setAllocations(updatedAllocations);
        persistDemo({ allocations: updatedAllocations });
        toast.success(t.toasts.allocationsCopied(prevRows.length));
        return true;
      }

      const res = await copyPrevAllocAction(targetMonth);
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.allocationsCopyFailed);
        return false;
      }

      if (res.data.length === 0) {
        toast.error(t.toasts.allocationsCopyEmpty);
        return false;
      }

      setAllocations((prev) => {
        const nextMap = new Map<string, PocketAllocation>();
        for (const a of prev) {
          nextMap.set(`${a.pocket_id}:${a.budget_month}`, a);
        }
        for (const row of res.data!) {
          nextMap.set(`${row.pocket_id}:${row.budget_month}`, row);
        }
        return Array.from(nextMap.values());
      });
      toast.success(t.toasts.allocationsCopied(res.data.length));
      router.refresh();
      return true;
    },
    [mode, activePockets, allocations, persistDemo, router, t.toasts]
  );

  // ==================== INCOMES ====================
  const addIncome = useCallback(
    async (input: IncomeInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error(t.toasts.incomeAmountRequired);
        return false;
      }
      const source = input.source.trim();
      if (!source) {
        toast.error(t.toasts.incomeSourceRequired);
        return false;
      }
      const note = input.note?.trim() || null;

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const newInc: Income = {
          id: nextIncomeId,
          user_id: DEMO_USER_ID,
          amount,
          income_date: input.income_date,
          source,
          note,
          created_at: nowIso,
          updated_at: nowIso,
        };
        const updatedIncomes = [newInc, ...incomes].sort(
          (a, b) =>
            b.income_date.localeCompare(a.income_date) || b.id - a.id
        );
        const updatedNextIncomeId = nextIncomeId + 1;
        setIncomes(updatedIncomes);
        setNextIncomeId(updatedNextIncomeId);
        setActiveMonth(input.income_date.slice(0, 7));
        persistDemo({
          incomes: updatedIncomes,
          nextIncomeId: updatedNextIncomeId,
        });
        toast.success(t.toasts.incomeSaved(formatRupiah(amount)));
        return true;
      }

      const res = await addIncomeAction({
        amount,
        income_date: input.income_date,
        source,
        note,
      });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.incomeSaveFailed);
        return false;
      }

      setIncomes((prev) =>
        [res.data!, ...prev].sort(
          (a, b) => b.income_date.localeCompare(a.income_date) || b.id - a.id
        )
      );
      setActiveMonth(input.income_date.slice(0, 7));
      toast.success(t.toasts.incomeSaved(formatRupiah(amount)));
      router.refresh();
      return true;
    },
    [mode, nextIncomeId, incomes, persistDemo, router, t.toasts]
  );

  const updateIncome = useCallback(
    async (id: number, input: IncomeInput): Promise<boolean> => {
      const amount = Math.round(input.amount);
      if (!amount || amount <= 0) {
        toast.error(t.toasts.incomeAmountRequired);
        return false;
      }
      const source = input.source.trim();
      if (!source) {
        toast.error(t.toasts.incomeSourceRequired);
        return false;
      }
      const note = input.note?.trim() || null;

      if (mode === "demo") {
        const nowIso = new Date().toISOString();
        const updatedIncomes = incomes
          .map((inc) =>
            inc.id === id
              ? {
                  ...inc,
                  amount,
                  income_date: input.income_date,
                  source,
                  note,
                  updated_at: nowIso,
                }
              : inc
          )
          .sort(
            (a, b) =>
              b.income_date.localeCompare(a.income_date) || b.id - a.id
          );
        setIncomes(updatedIncomes);
        setActiveMonth(input.income_date.slice(0, 7));
        persistDemo({ incomes: updatedIncomes });
        toast.success(t.toasts.incomeUpdated);
        return true;
      }

      const res = await updateIncomeAction(id, {
        amount,
        income_date: input.income_date,
        source,
        note,
      });
      if (!res.success || !res.data) {
        toast.error(res.error ?? t.toasts.incomeUpdateFailed);
        return false;
      }

      setIncomes((prev) =>
        prev
          .map((inc) => (inc.id === id ? res.data! : inc))
          .sort(
            (a, b) => b.income_date.localeCompare(a.income_date) || b.id - a.id
          )
      );
      setActiveMonth(input.income_date.slice(0, 7));
      toast.success(t.toasts.incomeUpdated);
      router.refresh();
      return true;
    },
    [mode, incomes, persistDemo, router, t.toasts]
  );

  const deleteIncome = useCallback(
    async (id: number): Promise<boolean> => {
      if (mode === "demo") {
        const updatedIncomes = incomes.filter((inc) => inc.id !== id);
        setIncomes(updatedIncomes);
        persistDemo({ incomes: updatedIncomes });
        toast.success(t.toasts.incomeDeleted);
        return true;
      }

      const res = await deleteIncomeAction(id);
      if (!res.success) {
        toast.error(res.error ?? t.toasts.incomeDeleteFailed);
        return false;
      }

      setIncomes((prev) => prev.filter((inc) => inc.id !== id));
      toast.success(t.toasts.incomeDeleted);
      router.refresh();
      return true;
    },
    [mode, incomes, persistDemo, router, t.toasts]
  );

  const resetDemoData = useCallback(() => {
    if (mode !== "demo") return;
    const seed = createDemoSeedData();
    const txSeq = seed.transactions.reduce((m, tx) => Math.max(m, tx.id), 0) + 1;
    const catSeq = seed.categories.reduce((m, c) => Math.max(m, c.id), 6) + 1;
    const pocketSeq = seed.pockets.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    const incomeSeq =
      seed.incomes.reduce((m, inc) => Math.max(m, inc.id), 0) + 1;

    setCategories(seed.categories);
    setPockets(seed.pockets);
    setIncomes(seed.incomes);
    setAllocations(seed.allocations);
    setTransactions(seed.transactions);
    setZeroSpendDates(seed.zeroSpendDates);
    setNextTxId(txSeq);
    setNextCatId(catSeq);
    setNextPocketId(pocketSeq);
    setNextIncomeId(incomeSeq);
    setActiveMonth(todayStr.slice(0, 7));

    writeDemoStorage({
      categories: seed.categories,
      pockets: seed.pockets,
      incomes: seed.incomes,
      allocations: seed.allocations,
      transactions: seed.transactions,
      zeroSpendDates: seed.zeroSpendDates,
      nextTxId: txSeq,
      nextCatId: catSeq,
      nextPocketId: pocketSeq,
      nextIncomeId: incomeSeq,
    });
    toast.success(t.toasts.demoReset);
  }, [mode, todayStr, t.toasts]);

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
      pockets,
      activePockets,
      incomes,
      allocations,
      transactions,
      zeroSpendDates,
      hasTodayTransaction,
      isTodayZeroSpend,
      isQuickAddOpen,
      editingTransaction,
      defaultQuickAddPocketId,
      openQuickAdd,
      closeQuickAdd,
      getCategoryById,
      getPocketById,
      buildMonthlyReport,
      buildMonthlyPocketOverview,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      markZeroSpend,
      unmarkZeroSpend,
      createCategory,
      updateCategory,
      deleteCategory,
      createPocket,
      updatePocket,
      deletePocket,
      setPocketAllocation,
      copyPreviousMonthAllocations,
      addIncome,
      updateIncome,
      deleteIncome,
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
      pockets,
      activePockets,
      incomes,
      allocations,
      transactions,
      zeroSpendDates,
      hasTodayTransaction,
      isTodayZeroSpend,
      isQuickAddOpen,
      editingTransaction,
      defaultQuickAddPocketId,
      openQuickAdd,
      closeQuickAdd,
      getCategoryById,
      getPocketById,
      buildMonthlyReport,
      buildMonthlyPocketOverview,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      markZeroSpend,
      unmarkZeroSpend,
      createCategory,
      updateCategory,
      deleteCategory,
      createPocket,
      updatePocket,
      deletePocket,
      setPocketAllocation,
      copyPreviousMonthAllocations,
      addIncome,
      updateIncome,
      deleteIncome,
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
