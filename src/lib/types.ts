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
  pocket_id: number | null;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface BudgetPocket {
  id: number;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  rollover_enabled: boolean;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Income {
  id: number;
  user_id: string;
  amount: number;
  income_date: string; // YYYY-MM-DD
  source: string;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface PocketAllocation {
  user_id: string;
  pocket_id: number;
  budget_month: string; // YYYY-MM
  allocated_amount: number;
  updated_at: string;
}

export interface PocketMonthlySummary {
  pocket: BudgetPocket;
  allocated: number;
  carryOver: number;
  available: number;
  spent: number;
  remaining: number;
  percentage: number;
  txCount: number;
}

export interface MonthlyPocketOverview {
  month: string;
  totalIncome: number;
  totalAllocated: number;
  unassigned: number;
  pocketSummaries: PocketMonthlySummary[];
  unassignedPocketSpent: number;
  unassignedPocketTxCount: number;
  hasPreviousMonthAllocations: boolean;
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

export type ReportPocketFilter = "all" | "unassigned" | number;

export interface MonthlyReportData {
  month: string; // YYYY-MM
  pocketFilter: ReportPocketFilter;
  selectedPocket: BudgetPocket | null;
  selectedPocketSummary: PocketMonthlySummary | null;
  pocketOverview: MonthlyPocketOverview;
  hasPocketData: boolean;
  totalMonthSpending: number;
  totalAmount: number;
  avgPerDay: number;
  txCount: number;
  zeroSpendCount: number;
  daysElapsed: number;
  daysInMonth: number;
  categoryBreakdown: CategoryBreakdownItem[];
  dailyTotals: DailyTotalItem[];
  transactions: Array<
    Transaction & { category: Category; pocket: BudgetPocket | null }
  >;
}

export interface UserProfile {
  email: string | null;
  mode: "supabase" | "demo";
}

export interface TransactionInput {
  category_id: number;
  pocket_id?: number | null;
  amount: number;
  transaction_date: string; // YYYY-MM-DD
  note?: string | null;
}

export interface BudgetPocketInput {
  name: string;
  icon: string;
  color: string;
  rollover_enabled: boolean;
}

export interface IncomeInput {
  amount: number;
  income_date: string; // YYYY-MM-DD
  source: string;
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
