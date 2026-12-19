import { DEFAULT_CATEGORIES } from "@/lib/constants";
import { getTodayDateStr, shiftDate, shiftMonth, getDaysInMonth } from "@/lib/format";
import type { Category, Transaction } from "@/lib/types";

export const DEMO_USER_ID = "demo-user-local";

export function createDemoSeedData(): {
  categories: Category[];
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
  let nextId = 1;
  const makeTx = (
    date: string,
    categoryId: number,
    amount: number,
    note: string
  ): Transaction => ({
    id: nextId++,
    user_id: DEMO_USER_ID,
    category_id: categoryId,
    amount,
    transaction_date: date,
    note,
    created_at: nowIso,
    updated_at: nowIso,
  });

  // Intentionally leave today empty so the Zero-Spend Day contextual banner appears immediately.
  const transactions: Transaction[] = [
    // Current month (or trailing recent days if early in the month)
    makeTx(clampCurrentDay(1), 2, 24000, "Kopi Susu Gula Aren"),
    makeTx(clampCurrentDay(1), 1, 32000, "Makan Siang Nasi Padang"),
    makeTx(clampCurrentDay(2), 3, 45000, "Isi Bensin Pertamax"),
    makeTx(clampCurrentDay(2), 1, 48000, "Sate Ayam + Lontong"),
    makeTx(clampCurrentDay(3), 3, 58000, "GrabCar ke Kantor"),
    makeTx(clampCurrentDay(3), 2, 28000, "Matcha Latte Sore"),
    makeTx(clampCurrentDay(5), 4, 285000, "Belanja Bulanan Minimarket"),
    makeTx(clampCurrentDay(6), 1, 115000, "Makan Malam Ramen"),
    makeTx(clampCurrentDay(9), 6, 75000, "Potong Rambut"),
  ];

  // Ensure bills/routine appear in current month on a past day (not today)
  if (currentDay > 5) {
    transactions.push(
      makeTx(`${currentMonth}-02`, 5, 420000, "Tagihan Internet & Listrik")
    );
  } else if (currentDay > 1) {
    transactions.push(
      makeTx(`${currentMonth}-01`, 5, 420000, "Tagihan Internet & Listrik")
    );
  } else {
    transactions.push(makeTx(prevDate(28), 5, 420000, "Tagihan Internet & Listrik"));
  }

  // Previous month sample transactions (for testing month switcher)
  transactions.push(
    makeTx(prevDate(26), 1, 95000, "Ayam Bakar & Es Teh"),
    makeTx(prevDate(23), 4, 310000, "Kebutuhan Rumah Tangga"),
    makeTx(prevDate(19), 3, 120000, "Top Up E-Money & Tol"),
    makeTx(prevDate(14), 2, 35000, "Es Kopi & Croissant"),
    makeTx(prevDate(5), 5, 410000, "Tagihan Internet & Listrik")
  );

  // Guard: never let any seed transaction land on today
  const filteredTransactions = transactions.filter(
    (tx) => tx.transaction_date !== today
  );

  // Deduplicate zero-spend dates and ensure none collide with transactions or today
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
    transactions: filteredTransactions.sort((a, b) =>
      b.transaction_date.localeCompare(a.transaction_date) || b.id - a.id
    ),
    zeroSpendDates,
  };
}
