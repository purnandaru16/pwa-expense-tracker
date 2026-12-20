import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { ExpenseStoreProvider } from "@/components/ExpenseStoreProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { PwaProvider } from "@/components/PwaProvider";
import { QuickAddDrawer } from "@/components/QuickAddDrawer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { getTodayDateStr } from "@/lib/format";
import { LOCALE_COOKIE_NAME, normalizeLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type {
  BudgetPocket,
  Category,
  Income,
  PocketAllocation,
  Transaction,
} from "@/lib/types";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "CatatUang — Pencatat Pengeluaran",
  description:
    "Pencatat pengeluaran harian minimalis yang cepat diakses dari iPhone, Android & Web (PWA).",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CatatUang",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

async function loadInitialData(): Promise<{
  mode: "supabase" | "demo";
  userEmail: string | null;
  categories: Category[];
  pockets: BudgetPocket[];
  incomes: Income[];
  allocations: PocketAllocation[];
  transactions: Transaction[];
  zeroSpendDates: string[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      mode: "demo",
      userEmail: null,
      categories: [],
      pockets: [],
      incomes: [],
      allocations: [],
      transactions: [],
      zeroSpendDates: [],
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        mode: "supabase",
        userEmail: null,
        categories: [],
        pockets: [],
        incomes: [],
        allocations: [],
        transactions: [],
        zeroSpendDates: [],
      };
    }

    const [catRes, txRes, logRes, pocketRes, incomeRes, allocRes] =
      await Promise.all([
        supabase
          .from("categories")
          .select("*")
          .or(`user_id.is.null,user_id.eq.${user.id}`)
          .order("id", { ascending: true }),
        supabase
          .from("transactions")
          .select("*")
          .eq("user_id", user.id)
          .order("transaction_date", { ascending: false })
          .order("id", { ascending: false }),
        supabase
          .from("daily_logs")
          .select("log_date")
          .eq("user_id", user.id)
          .eq("is_zero_spend", true),
        supabase
          .from("budget_pockets")
          .select("*")
          .eq("user_id", user.id)
          .order("sort_order", { ascending: true })
          .order("id", { ascending: true }),
        supabase
          .from("incomes")
          .select("*")
          .eq("user_id", user.id)
          .order("income_date", { ascending: false })
          .order("id", { ascending: false }),
        supabase
          .from("pocket_allocations")
          .select("*")
          .eq("user_id", user.id),
      ]);

    const categories: Category[] = (catRes.data ?? []).map((c) => ({
      id: Number(c.id),
      user_id: c.user_id ? String(c.user_id) : null,
      name: String(c.name),
      icon: String(c.icon),
      color: String(c.color),
      is_active: Boolean(c.is_active),
    }));

    const transactions: Transaction[] = (txRes.data ?? []).map((tx) => ({
      id: Number(tx.id),
      user_id: String(tx.user_id),
      category_id: Number(tx.category_id),
      pocket_id:
        tx.pocket_id === null || tx.pocket_id === undefined
          ? null
          : Number(tx.pocket_id),
      amount: Number(tx.amount),
      transaction_date: String(tx.transaction_date),
      note: tx.note === null || tx.note === undefined ? null : String(tx.note),
      created_at: String(tx.created_at),
      updated_at: String(tx.updated_at),
    }));

    const zeroSpendDates = (logRes.data ?? []).map((l) => String(l.log_date));

    // Gracefully default to empty arrays if migration 0003_budget_pockets.sql hasn't been run yet
    const pockets: BudgetPocket[] = pocketRes.error
      ? []
      : (pocketRes.data ?? []).map((p) => ({
          id: Number(p.id),
          user_id: String(p.user_id),
          name: String(p.name),
          icon: String(p.icon),
          color: String(p.color),
          rollover_enabled: Boolean(p.rollover_enabled),
          is_active: Boolean(p.is_active),
          sort_order: Number(p.sort_order ?? 0),
          created_at: String(p.created_at),
          updated_at: String(p.updated_at),
        }));

    const incomes: Income[] = incomeRes.error
      ? []
      : (incomeRes.data ?? []).map((inc) => ({
          id: Number(inc.id),
          user_id: String(inc.user_id),
          amount: Number(inc.amount),
          income_date: String(inc.income_date),
          source: String(inc.source),
          note:
            inc.note === null || inc.note === undefined
              ? null
              : String(inc.note),
          created_at: String(inc.created_at),
          updated_at: String(inc.updated_at),
        }));

    const allocations: PocketAllocation[] = allocRes.error
      ? []
      : (allocRes.data ?? []).map((a) => ({
          user_id: String(a.user_id),
          pocket_id: Number(a.pocket_id),
          budget_month: String(a.budget_month),
          allocated_amount: Number(a.allocated_amount),
          updated_at: String(a.updated_at),
        }));

    return {
      mode: "supabase",
      userEmail: user.email ?? null,
      categories,
      pockets,
      incomes,
      allocations,
      transactions,
      zeroSpendDates,
    };
  } catch {
    return {
      mode: "supabase",
      userEmail: null,
      categories: [],
      pockets: [],
      incomes: [],
      allocations: [],
      transactions: [],
      zeroSpendDates: [],
    };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [initialData, cookieStore] = await Promise.all([
    loadInitialData(),
    cookies(),
  ]);
  const initialLocale = normalizeLocale(
    cookieStore.get(LOCALE_COOKIE_NAME)?.value
  );
  const todayStr = getTodayDateStr();

  return (
    <html
      lang={initialLocale}
      suppressHydrationWarning
      className={inter.variable}
    >
      <body className="font-sans antialiased bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider initialLocale={initialLocale}>
            <PwaProvider>
              <ExpenseStoreProvider
                mode={initialData.mode}
                userEmail={initialData.userEmail}
                todayStr={todayStr}
                initialCategories={initialData.categories}
                initialPockets={initialData.pockets}
                initialIncomes={initialData.incomes}
                initialAllocations={initialData.allocations}
                initialTransactions={initialData.transactions}
                initialZeroSpendDates={initialData.zeroSpendDates}
              >
                <div className="mx-auto min-h-[100dvh] w-full max-w-[460px] bg-background relative">
                  <main>{children}</main>
                  <BottomNav />
                  <QuickAddDrawer />
                </div>
                <Toaster />
              </ExpenseStoreProvider>
            </PwaProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
