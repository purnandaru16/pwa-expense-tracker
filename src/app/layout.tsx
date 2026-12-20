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
import type { Category, Transaction } from "@/lib/types";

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
  transactions: Transaction[];
  zeroSpendDates: string[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      mode: "demo",
      userEmail: null,
      categories: [],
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
        transactions: [],
        zeroSpendDates: [],
      };
    }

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
        .order("transaction_date", { ascending: false })
        .order("id", { ascending: false }),
      supabase
        .from("daily_logs")
        .select("log_date")
        .eq("user_id", user.id)
        .eq("is_zero_spend", true),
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
      amount: Number(tx.amount),
      transaction_date: String(tx.transaction_date),
      note: tx.note === null || tx.note === undefined ? null : String(tx.note),
      created_at: String(tx.created_at),
      updated_at: String(tx.updated_at),
    }));

    const zeroSpendDates = (logRes.data ?? []).map((l) => String(l.log_date));

    return {
      mode: "supabase",
      userEmail: user.email ?? null,
      categories,
      transactions,
      zeroSpendDates,
    };
  } catch {
    return {
      mode: "supabase",
      userEmail: null,
      categories: [],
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
