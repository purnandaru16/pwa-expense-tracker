export interface Category {
  id: number;
  user_id: string | null;
  name: string;
  icon: string;
  color: string;
  is_active: boolean;
}

export interface Transaction {
  id: number;
  user_id: string;
  category_id: number;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyLog {
  user_id: string;
  log_date: string; // YYYY-MM-DD
  is_zero_spend: boolean;
  updated_at: string;
}

export interface CategoryBreakdownItem {
  category: Category;
  total: number;
  count: number;
  percentage: number;
}

export interface DailyTotalItem {
  day: number;
  dateStr: string;
  total: number;
}

export interface MonthlyReportData {
  month: string; // YYYY-MM
  totalAmount: number;
  avgPerDay: number;
  txCount: number;
  zeroSpendCount: number;
  daysElapsed: number;
  daysInMonth: number;
  categoryBreakdown: CategoryBreakdownItem[];
  dailyTotals: DailyTotalItem[];
  transactions: Array<Transaction & { category: Category }>;
}

export interface UserProfile {
  email: string | null;
  mode: "supabase" | "demo";
}

export interface TransactionInput {
  category_id: number;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  note?: string | null;
}

export interface CategoryInput {
  name: string;
  icon: string;
  color: string;
}

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
