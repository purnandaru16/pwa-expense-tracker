import { DEFAULT_CATEGORIES } from "@/lib/constants";
import {
  getDaysInMonth,
  getTodayDateStr,
  shiftDate,
  shiftMonth,
} from "@/lib/format";
import type {
  BudgetPocket,
  Category,
  Income,
  PocketAllocation,
  Transaction,
} from "@/lib/types";

export const DEMO_USER_ID = "demo-user-local";

export function createDemoSeedData(): {
  categories: Category[];
  pockets: BudgetPocket[];
  incomes: Income[];
  allocations: PocketAllocation[];
  transactions: Transaction[];
  zeroSpendDates: string[];
} {
  const today = getTodayDateStr();
  const currentMonth = today.slice(0, 7);
  const currentDay = Number(today.slice(8, 10));
  const prevMonth = shiftMonth(currentMonth, -1);
  const prevMonthDays = getDaysInMonth(prevMonth);

  const clampCurrentDay = (daysAgo: number): string => {
    const targetDay = currentDay - daysAgo;
    if (targetDay >= 1) {
      return `${currentMonth}-${String(targetDay).padStart(2, "0")}`;
    }
    return shiftDate(today, -daysAgo);
  };

  const prevDate = (day: number): string => {
    const safeDay = Math.min(Math.max(1, day), prevMonthDays);
    return `${prevMonth}-${String(safeDay).padStart(2, "0")}`;
  };

  const nowIso = new Date().toISOString();

  // 3 demo pockets: Harian (reset), Rumah Tangga (reset), Tabungan (rollover ON)
  const pockets: BudgetPocket[] = [
    {
      id: 1,
      user_id: DEMO_USER_ID,
      name: "Kantong Harian",
      icon: "wallet",
      color: "#F97316",
      rollover_enabled: false,
      is_active: true,
      sort_order: 0,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 2,
      user_id: DEMO_USER_ID,
      name: "Kantong Rumah Tangga",
      icon: "home",
      color: "#14B8A6",
      rollover_enabled: false,
      is_active: true,
      sort_order: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 3,
      user_id: DEMO_USER_ID,
      name: "Kantong Tabungan",
      icon: "piggy-bank",
      color: "#10B981",
      rollover_enabled: true,
      is_active: true,
      sort_order: 2,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const incomes: Income[] = [
    {
      id: 1,
      user_id: DEMO_USER_ID,
      amount: 5000000,
      income_date: `${currentMonth}-01`,
      source: "Gaji Bulanan",
      note: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 2,
      user_id: DEMO_USER_ID,
      amount: 5000000,
      income_date: prevDate(1),
      source: "Gaji Bulanan",
      note: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  // Leave Rp 500.000 unassigned in current month so the "Belum Dialokasikan" flow is immediately visible.
  const allocations: PocketAllocation[] = [
    {
      user_id: DEMO_USER_ID,
      pocket_id: 1,
      budget_month: currentMonth,
      allocated_amount: 1500000,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_USER_ID,
      pocket_id: 2,
      budget_month: currentMonth,
      allocated_amount: 2000000,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_USER_ID,
      pocket_id: 3,
      budget_month: currentMonth,
      allocated_amount: 1000000,
      updated_at: nowIso,
    },
    // Previous month allocations (Kantong Tabungan carries over Rp 1.000.000 -> shows rollover badge)
    {
      user_id: DEMO_USER_ID,
      pocket_id: 1,
      budget_month: prevMonth,
      allocated_amount: 1500000,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_USER_ID,
      pocket_id: 2,
      budget_month: prevMonth,
      allocated_amount: 2000000,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_USER_ID,
      pocket_id: 3,
      budget_month: prevMonth,
      allocated_amount: 1000000,
      updated_at: nowIso,
    },
  ];

  let nextId = 1;
  const makeTx = (
    date: string,
    categoryId: number,
    amount: number,
    note: string,
    pocketId: number | null
  ): Transaction => ({
    id: nextId++,
    user_id: DEMO_USER_ID,
    category_id: categoryId,
    pocket_id: pocketId,
    amount,
    transaction_date: date,
    note,
    created_at: nowIso,
    updated_at: nowIso,
  });

  // Intentionally leave today empty so the Zero-Spend Day contextual banner appears immediately.
  const transactions: Transaction[] = [
    makeTx(clampCurrentDay(1), 2, 24000, "Kopi Susu Gula Aren", 1),
    makeTx(clampCurrentDay(1), 1, 32000, "Makan Siang Nasi Padang", 1),
    makeTx(clampCurrentDay(2), 3, 45000, "Isi Bensin Pertamax", 1),
    makeTx(clampCurrentDay(2), 1, 48000, "Sate Ayam + Lontong", 1),
    makeTx(clampCurrentDay(3), 3, 58000, "GrabCar ke Kantor", 1),
    makeTx(clampCurrentDay(3), 2, 28000, "Matcha Latte Sore", 1),
    makeTx(clampCurrentDay(5), 4, 285000, "Belanja Bulanan Minimarket", 2),
    makeTx(clampCurrentDay(6), 1, 115000, "Makan Malam Ramen", 1),
    // Intentionally leave 1 transaction without pocket to demonstrate optional pocket assignment
    makeTx(clampCurrentDay(9), 6, 75000, "Potong Rambut", null),
  ];

  if (currentDay > 5) {
    transactions.push(
      makeTx(`${currentMonth}-02`, 5, 420000, "Tagihan Internet & Listrik", 2)
    );
  } else if (currentDay > 1) {
    transactions.push(
      makeTx(`${currentMonth}-01`, 5, 420000, "Tagihan Internet & Listrik", 2)
    );
  } else {
    transactions.push(
      makeTx(prevDate(28), 5, 420000, "Tagihan Internet & Listrik", 2)
    );
  }

  // Previous month transactions
  transactions.push(
    makeTx(prevDate(26), 1, 95000, "Ayam Bakar & Es Teh", 1),
    makeTx(prevDate(23), 4, 310000, "Kebutuhan Rumah Tangga", 2),
    makeTx(prevDate(19), 3, 120000, "Top Up E-Money & Tol", 1),
    makeTx(prevDate(14), 2, 35000, "Es Kopi & Croissant", 1),
    makeTx(prevDate(5), 5, 410000, "Tagihan Internet & Listrik", 2)
  );

  const filteredTransactions = transactions.filter(
    (tx) => tx.transaction_date !== today
  );

  const txDates = new Set(filteredTransactions.map((tx) => tx.transaction_date));
  const candidateZeroDates = [
    clampCurrentDay(4),
    clampCurrentDay(7),
    clampCurrentDay(8),
    prevDate(22),
    prevDate(17),
  ];
  const zeroSpendDates = Array.from(
    new Set(candidateZeroDates.filter((d) => d !== today && !txDates.has(d)))
  );

  return {
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    pockets,
    incomes,
    allocations,
    transactions: filteredTransactions.sort(
      (a, b) =>
        b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
    ),
    zeroSpendDates,
  };
}
