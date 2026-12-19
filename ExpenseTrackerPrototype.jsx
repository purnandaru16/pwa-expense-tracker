"use client";

/**
 * ExpenseTrackerPrototype.jsx
 * ---------------------------------------------------------------------------
 * Prototipe UI Interaktif — PWA Pencatat Pengeluaran (Gaya Minimalis ala Dime)
 * Target Stack Implementasi: Next.js (App Router) + Tailwind CSS + shadcn/ui + Vaul + Lucide React + Supabase
 *
 * Panduan Implementasi untuk Antigravity (agy):
 * 1. File ini berisi prototipe lengkap 1-file yang mencakup 3 tab utama (Dashboard, Laporan, Pengaturan)
 *    serta Quick Add Bottom Sheet dengan Custom Numpad (0-9 + tombol pintas "000").
 * 2. Saat migrasi ke struktur produksi Next.js App Router:
 *    - Pecah state dummy (INITIAL_TRANSACTIONS, CATEGORIES) menjadi query Supabase (lihat expense_tracker_pwa_design.md).
 *    - Ganti custom bottom sheet overlay dengan `Drawer` dari shadcn/ui (Vaul) untuk gestur drag-to-dismiss native iOS.
 *    - Hubungkan tombol Export PDF dengan `jsPDF` + `jspdf-autotable` + Web Share API (`navigator.share`).
 *    - Hubungkan toggle Smart Reminder dengan Service Worker + VAPID Web Push subscription.
 * 3. Pertahankan detail native-feel iOS:
 *    - `tabular-nums` pada seluruh nominal Rupiah.
 *    - `text-base` (>=16px) pada input catatan agar Safari iOS tidak auto-zoom.
 *    - `pb-[env(safe-area-inset-bottom)]` dan `pt-[env(safe-area-inset-top)]` untuk iPhone notch/home indicator.
 *    - `touch-action: manipulation` pada tombol keypad.
 */

import React, { useMemo, useState } from "react";
import {
  Bell,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Delete,
  Download,
  FileText,
  Home,
  PieChart,
  Plus,
  Receipt,
  Settings,
  Share,
  ShoppingBag,
  Sparkles,
  Trash2,
  Utensils,
  Car,
  X,
  Zap,
} from "lucide-react";

// ============================================================================
// 1. MASTER KATEGORI & DATA DUMMY (Ganti dengan fetch Supabase saat produksi)
// ============================================================================

const CATEGORIES = [
  { id: "makan", name: "Makan", icon: "utensils", color: "#18181B", softBg: "#F4F4F5" },
  { id: "kopi", name: "Kopi & Jajan", icon: "coffee", color: "#D97706", softBg: "#FEF3C7" },
  { id: "transport", name: "Transport", icon: "car", color: "#2563EB", softBg: "#DBEAFE" },
  { id: "belanja", name: "Belanja", icon: "shopping-bag", color: "#7C3AED", softBg: "#EDE9FE" },
  { id: "tagihan", name: "Tagihan", icon: "zap", color: "#DC2626", softBg: "#FEE2E2" },
  { id: "lainnya", name: "Lainnya", icon: "receipt", color: "#0D9488", softBg: "#CCFBF1" },
];

const MONTHS = [
  { key: "2026-11", label: "November 2026", daysInMonth: 30 },
  { key: "2026-12", label: "Desember 2026", daysInMonth: 31 },
];

const TODAY_ISO = "2026-12-18";

const INITIAL_TRANSACTIONS = [
  // Desember 2026
  { id: 101, categoryId: "makan", amount: 32000, date: "2026-12-17", note: "Nasi Padang siang" },
  { id: 102, categoryId: "kopi", amount: 24000, date: "2026-12-17", note: "Es kopi susu gula aren" },
  { id: 103, categoryId: "transport", amount: 18500, date: "2026-12-16", note: "Ojek ke stasiun" },
  { id: 104, categoryId: "belanja", amount: 145000, date: "2026-12-15", note: "Popok & kebutuhan rumah" },
  { id: 105, categoryId: "makan", amount: 48000, date: "2026-12-15", note: "Ayam bakar keluarga" },
  { id: 106, categoryId: "tagihan", amount: 350000, date: "2026-12-10", note: "Token listrik & internet" },
  { id: 107, categoryId: "kopi", amount: 22000, date: "2026-12-08", note: "Roti & kopi pagi" },
  { id: 108, categoryId: "transport", amount: 55000, date: "2026-12-05", note: "Isi bensin motor" },
  { id: 109, categoryId: "lainnya", amount: 75000, date: "2026-12-02", note: "Potong rambut & parkir" },
  // November 2026
  { id: 201, categoryId: "tagihan", amount: 350000, date: "2026-11-10", note: "Internet bulanan" },
  { id: 202, categoryId: "makan", amount: 185000, date: "2026-11-18", note: "Makan malam akhir pekan" },
  { id: 203, categoryId: "belanja", amount: 210000, date: "2026-11-22", note: "Belanja bulanan minimarket" },
  { id: 204, categoryId: "transport", amount: 95000, date: "2026-11-25", note: "Bensin & tol" },
  { id: 205, categoryId: "kopi", amount: 64000, date: "2026-11-28", note: "Kopi bareng teman" },
];

// ============================================================================
// 2. HELPERS FORMAT & IKON
// ============================================================================

function formatRupiah(amount) {
  return "Rp" + new Intl.NumberFormat("id-ID").format(amount || 0);
}

function formatDateHeading(isoDate) {
  if (isoDate === TODAY_ISO) return "Hari Ini • 18 Des";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(dateObj);
}

function CategoryIcon({ icon, className = "w-4 h-4" }) {
  switch (icon) {
    case "utensils":
      return <Utensils className={className} />;
    case "coffee":
      return <Coffee className={className} />;
    case "car":
      return <Car className={className} />;
    case "shopping-bag":
      return <ShoppingBag className={className} />;
    case "zap":
      return <Zap className={className} />;
    default:
      return <Receipt className={className} />;
  }
}

// ============================================================================
// 3. KOMPONEN UTAMA PROTOTIPE
// ============================================================================

export default function ExpenseTrackerPrototype() {
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" | "report" | "settings"
  const [monthIndex, setMonthIndex] = useState(1); // Default: Desember 2026
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [zeroSpendDates, setZeroSpendDates] = useState({}); // { "2026-12-18": true }
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState(null);

  // Quick Add Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [amountDigits, setAmountDigits] = useState("0");
  const [selectedCatId, setSelectedCatId] = useState(CATEGORIES[0].id);
  const [noteInput, setNoteInput] = useState("");
  const [dateInput, setDateInput] = useState(TODAY_ISO);

  // Report PDF Preview & iOS Share Sheet state
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);

  // Smart Reminder Settings & Simulation state
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState("20:30");
  const [iosPushBanner, setIosPushBanner] = useState(null);

  // Toast feedback ringan (pengganti Sonner di prototipe)
  const [toastMessage, setToastMessage] = useState(null);

  const currentMonth = MONTHS[monthIndex];

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  // Filter transaksi berdasarkan bulan aktif
  const monthTransactions = useMemo(() => {
    return transactions
      .filter((tx) => tx.date.startsWith(currentMonth.key))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
  }, [transactions, currentMonth.key]);

  const totalMonthAmount = useMemo(
    () => monthTransactions.reduce((sum, tx) => sum + tx.amount, 0),
    [monthTransactions]
  );

  // Ringkasan per kategori untuk Stacked Bar & Tabel Laporan
  const categoryBreakdown = useMemo(() => {
    const map = {};
    for (const tx of monthTransactions) {
      map[tx.categoryId] = (map[tx.categoryId] || 0) + tx.amount;
    }
    return CATEGORIES.map((cat) => {
      const total = map[cat.id] || 0;
      const pct = totalMonthAmount > 0 ? (total / totalMonthAmount) * 100 : 0;
      return { ...cat, total, pct };
    })
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [monthTransactions, totalMonthAmount]);

  // Daftar transaksi terfilter (jika user mengetuk segmen stacked bar)
  const visibleTransactions = useMemo(() => {
    if (!selectedCategoryFilter) return monthTransactions;
    return monthTransactions.filter((tx) => tx.categoryId === selectedCategoryFilter);
  }, [monthTransactions, selectedCategoryFilter]);

  // Kelompokkan transaksi per tanggal + sub-total harian
  const groupedByDate = useMemo(() => {
    const groups = {};
    for (const tx of visibleTransactions) {
      if (!groups[tx.date]) {
        groups[tx.date] = { date: tx.date, subtotal: 0, items: [] };
      }
      groups[tx.date].items.push(tx);
      groups[tx.date].subtotal += tx.amount;
    }
    return Object.values(groups).sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [visibleTransactions]);

  // Status hari ini (untuk banner Zero-Spend & Smart Reminder)
  const hasTodayExpense = useMemo(
    () => transactions.some((tx) => tx.date === TODAY_ISO),
    [transactions]
  );
  const isTodayZeroSpend = Boolean(zeroSpendDates[TODAY_ISO]);

  // Data grafik batang harian (14 hari terakhir di bulan aktif atau 1..days)
  const dailyChartData = useMemo(() => {
    const byDay = {};
    for (const tx of monthTransactions) {
      const dayNum = Number(tx.date.split("-")[2]);
      byDay[dayNum] = (byDay[dayNum] || 0) + tx.amount;
    }
    const maxDay = currentMonth.key === "2026-12" ? 18 : currentMonth.daysInMonth;
    const startDay = Math.max(1, maxDay - 13);
    const bars = [];
    let maxVal = 1;
    for (let d = startDay; d <= maxDay; d++) {
      const val = byDay[d] || 0;
      if (val > maxVal) maxVal = val;
      bars.push({ day: d, amount: val });
    }
    return { bars, maxVal };
  }, [monthTransactions, currentMonth]);

  // ==========================================================================
  // 4. HANDLERS (CUSTOM NUMPAD, ZERO-SPEND, HAPUS, SIMULASI REMINDER)
  // ==========================================================================

  const openQuickAdd = () => {
    setAmountDigits("0");
    setNoteInput("");
    setDateInput(currentMonth.key === "2026-12" ? TODAY_ISO : `${currentMonth.key}-28`);
    setIsDrawerOpen(true);
  };

  const handleKeypadPress = (key) => {
    setAmountDigits((prev) => {
      if (key === "BACK") {
        return prev.length <= 1 ? "0" : prev.slice(0, -1);
      }
      if (key === "000") {
        if (prev === "0") return "0";
        const next = prev + "000";
        return next.length > 10 ? prev : next;
      }
      if (prev === "0") return key;
      const next = prev + key;
      return next.length > 10 ? prev : next;
    });
  };

  const handleSaveTransaction = () => {
    const numericAmount = parseInt(amountDigits, 10);
    if (!numericAmount || numericAmount <= 0) {
      showToast("Masukkan nominal terlebih dahulu");
      return;
    }

    const newTx = {
      id: Date.now(),
      categoryId: selectedCatId,
      amount: numericAmount,
      date: dateInput,
      note: noteInput.trim() || CATEGORIES.find((c) => c.id === selectedCatId)?.name || "Pengeluaran",
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Otomatis hapus status Zero-Spend di tanggal yang sama jika ada
    if (zeroSpendDates[dateInput]) {
      setZeroSpendDates((prev) => {
        const copy = { ...prev };
        delete copy[dateInput];
        return copy;
      });
    }

    setIsDrawerOpen(false);
    showToast(`Tersimpan: ${formatRupiah(numericAmount)}`);
  };

  const handleDeleteTransaction = (id) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    showToast("Transaksi dihapus");
  };

  const handleToggleZeroSpendToday = () => {
    setZeroSpendDates((prev) => {
      const nextVal = !prev[TODAY_ISO];
      showToast(
        nextVal
          ? "Hari ini ditandai Tidak Jajan (Reminder dimatikan)"
          : "Status Tidak Jajan dibatalkan"
      );
      return { ...prev, [TODAY_ISO]: nextVal };
    });
  };

  const handleSimulateSmartReminder = () => {
    if (!reminderEnabled) {
      showToast("Smart Reminder sedang nonaktif");
      return;
    }

    if (hasTodayExpense) {
      setIosPushBanner({
        skipped: true,
        title: "Cron 20:30 WIB — Tidak Perlu Notifikasi",
        body: "Sistem mendeteksi sudah ada transaksi hari ini. iPhone tetap tenang.",
      });
    } else if (isTodayZeroSpend) {
      setIosPushBanner({
        skipped: true,
        title: "Cron 20:30 WIB — Tidak Perlu Notifikasi",
        body: "Hari ini sudah ditandai Zero-Spend Day. Reminder dilewati.",
      });
    } else {
      setIosPushBanner({
        skipped: false,
        title: "CatatUang • sekarang",
        body: "Belum ada catatan pengeluaran hari ini. Lupa catat atau lagi hemat?",
      });
    }

    setTimeout(() => setIosPushBanner(null), 5000);
  };

  const getCategory = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

  // ==========================================================================
  // 5. RENDER UI (MOBILE FRAME ALA iOS PWA STANDALONE)
  // ==========================================================================

  return (
    <div className="min-h-screen bg-zinc-200/80 flex items-center justify-center p-0 sm:p-6 font-sans text-zinc-900 antialiased">
      {/* Frame iPhone / PWA Container */}
      <div className="relative w-full max-w-[412px] h-[100dvh] sm:h-[844px] bg-[#FAFAFA] sm:rounded-[44px] sm:shadow-2xl sm:border-[8px] sm:border-zinc-900 overflow-hidden flex flex-col">
        {/* Simulasi Status Bar & Dynamic Island iOS (Desktop Preview) */}
        <div className="hidden sm:flex items-center justify-between px-7 pt-3 pb-2 bg-[#FAFAFA] text-xs font-semibold text-zinc-900 select-none">
          <span className="tabular-nums">20:30</span>
          <div className="w-24 h-6 bg-zinc-900 rounded-full" />
          <div className="flex items-center gap-1.5">
            <span className="text-[10px]">5G</span>
            <div className="w-5 h-2.5 border border-zinc-900 rounded-sm p-[1px] flex items-center">
              <div className="w-3.5 h-full bg-zinc-900 rounded-[1px]" />
            </div>
          </div>
        </div>

        {/* Simulasi Banner Web Push Notification iOS */}
        {iosPushBanner && (
          <div className="absolute top-3 sm:top-12 left-3 right-3 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
            <div
              className={`rounded-2xl p-3.5 shadow-xl border backdrop-blur-md flex items-start gap-3 ${
                iosPushBanner.skipped
                  ? "bg-emerald-950/95 border-emerald-800 text-emerald-50"
                  : "bg-zinc-900/95 border-zinc-700 text-white"
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                {iosPushBanner.skipped ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : (
                  <Bell className="w-5 h-5 text-amber-300" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold tracking-tight">{iosPushBanner.title}</p>
                <p className="text-xs text-zinc-300 mt-0.5 leading-snug">{iosPushBanner.body}</p>
              </div>
              <button
                onClick={() => setIosPushBanner(null)}
                className="text-zinc-400 hover:text-white p-0.5"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-40 bg-zinc-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
            {toastMessage}
          </div>
        )}

        {/* ================================================================ */}
        {/* MAIN SCROLLABLE CONTENT                                          */}
        {/* ================================================================ */}
        <main className="flex-1 overflow-y-auto overscroll-y-none px-5 pt-3 pb-28">
          {/* -------------------- TAB 1: DASHBOARD -------------------- */}
          {activeTab === "dashboard" && (
            <div className="space-y-5">
              {/* Header & Navigasi Bulan */}
              <div className="flex items-center justify-between pt-1">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                    Pengeluaran
                  </p>
                  <h1 className="text-3xl font-bold tracking-tight text-zinc-950 tabular-nums mt-0.5">
                    {formatRupiah(totalMonthAmount)}
                  </h1>
                </div>

                {/* Month Switcher */}
                <div className="flex items-center bg-white border border-zinc-200/90 rounded-full p-1 shadow-xs">
                  <button
                    onClick={() => {
                      setMonthIndex((i) => Math.max(0, i - 1));
                      setSelectedCategoryFilter(null);
                    }}
                    disabled={monthIndex === 0}
                    className="p-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 touch-manipulation"
                    aria-label="Bulan sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold px-2 text-zinc-800 whitespace-nowrap">
                    {currentMonth.label.replace(" 2026", "")}
                  </span>
                  <button
                    onClick={() => {
                      setMonthIndex((i) => Math.min(MONTHS.length - 1, i + 1));
                      setSelectedCategoryFilter(null);
                    }}
                    disabled={monthIndex === MONTHS.length - 1}
                    className="p-1.5 rounded-full text-zinc-600 hover:bg-zinc-100 disabled:opacity-30 touch-manipulation"
                    aria-label="Bulan berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stacked Bar Proporsi Kategori ala Dime */}
              <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-500">Proporsi Kategori</span>
                  {selectedCategoryFilter ? (
                    <button
                      onClick={() => setSelectedCategoryFilter(null)}
                      className="text-xs font-semibold text-zinc-900 underline underline-offset-2"
                    >
                      Reset filter
                    </button>
                  ) : (
                    <span className="text-[11px] text-zinc-400">Ketuk segmen untuk filter</span>
                  )}
                </div>

                {/* Horizontal Stacked Bar */}
                <div className="h-3.5 w-full rounded-full bg-zinc-100 overflow-hidden flex gap-[2px]">
                  {categoryBreakdown.map((cat) => {
                    const isSelected = selectedCategoryFilter === cat.id;
                    const isDimmed = selectedCategoryFilter && !isSelected;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryFilter((prev) => (prev === cat.id ? null : cat.id))
                        }
                        style={{ width: `${Math.max(cat.pct, 4)}%`, backgroundColor: cat.color }}
                        className={`h-full transition-opacity duration-150 ${
                          isDimmed ? "opacity-25" : "opacity-100"
                        }`}
                        title={`${cat.name}: ${formatRupiah(cat.total)}`}
                      />
                    );
                  })}
                </div>

                {/* Legend Ringkas */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {categoryBreakdown.slice(0, 5).map((cat) => {
                    const isSelected = selectedCategoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setSelectedCategoryFilter((prev) => (prev === cat.id ? null : cat.id))
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                          isSelected
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-zinc-50 text-zinc-700 border-zinc-200/70 hover:bg-zinc-100"
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: isSelected ? "#FFFFFF" : cat.color }}
                        />
                        <span>{cat.name}</span>
                        <span className="tabular-nums opacity-75">{Math.round(cat.pct)}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Card: Zero-Spend Day (hanya tampil di bulan berjalan jika hari ini belum ada pengeluaran) */}
              {currentMonth.key === "2026-12" && !hasTodayExpense && (
                <div
                  className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 transition-colors ${
                    isTodayZeroSpend
                      ? "bg-emerald-50/90 border-emerald-200"
                      : "bg-white border-zinc-200/80 shadow-xs"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isTodayZeroSpend
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {isTodayZeroSpend ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 truncate">
                        {isTodayZeroSpend
                          ? "Zero-Spend Day aktif"
                          : "Belum ada catatan hari ini"}
                      </p>
                      <p className="text-[11px] text-zinc-500 leading-tight mt-0.5">
                        {isTodayZeroSpend
                          ? "Pengingat jam 20:30 otomatis dilewati."
                          : "Sedang hemat? Tandai agar reminder tidak bunyi."}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleToggleZeroSpendToday}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 touch-manipulation transition-colors ${
                      isTodayZeroSpend
                        ? "bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        : "bg-zinc-900 text-white hover:bg-zinc-800"
                    }`}
                  >
                    {isTodayZeroSpend ? "Batal" : "Tidak Jajan"}
                  </button>
                </div>
              )}

              {/* Daftar Transaksi Dikelompokkan per Tanggal */}
              <div className="space-y-4">
                {groupedByDate.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-zinc-200">
                    <p className="text-sm font-semibold text-zinc-700">Belum ada transaksi</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      Ketuk tombol + Catat di bawah untuk mulai mencatat.
                    </p>
                  </div>
                ) : (
                  groupedByDate.map((group) => (
                    <div key={group.date} className="space-y-2">
                      {/* Header Tanggal + Sub-total Harian */}
                      <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-zinc-500">
                          {formatDateHeading(group.date)}
                        </span>
                        <span className="text-xs font-semibold text-zinc-400 tabular-nums">
                          {formatRupiah(group.subtotal)}
                        </span>
                      </div>

                      {/* Card List Transaksi Harian */}
                      <div className="bg-white rounded-2xl border border-zinc-200/80 divide-y divide-zinc-100 overflow-hidden shadow-2xs">
                        {group.items.map((tx) => {
                          const cat = getCategory(tx.categoryId);
                          return (
                            <div
                              key={tx.id}
                              className="group flex items-center justify-between px-3.5 py-3 hover:bg-zinc-50/80 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                                  style={{ backgroundColor: cat.softBg, color: cat.color }}
                                >
                                  <CategoryIcon icon={cat.icon} className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-zinc-900 truncate">
                                    {tx.note}
                                  </p>
                                  <p className="text-[11px] text-zinc-400">{cat.name}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 pl-2">
                                <span className="text-sm font-semibold text-zinc-900 tabular-nums">
                                  {formatRupiah(tx.amount)}
                                </span>
                                <button
                                  onClick={() => handleDeleteTransaction(tx.id)}
                                  className="p-1.5 rounded-lg text-zinc-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                                  aria-label="Hapus transaksi"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* -------------------- TAB 2: LAPORAN & PDF -------------------- */}
          {activeTab === "report" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pt-1">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                    Laporan Bulanan
                  </p>
                  <h2 className="text-xl font-bold tracking-tight text-zinc-950 mt-0.5">
                    {currentMonth.label}
                  </h2>
                </div>
                <button
                  onClick={() => setIsPdfPreviewOpen(true)}
                  className="inline-flex items-center gap-1.5 bg-zinc-900 text-white text-xs font-semibold px-3.5 py-2 rounded-full hover:bg-zinc-800 shadow-xs touch-manipulation"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Export PDF
                </button>
              </div>

              {/* Ringkasan Angka */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs">
                  <p className="text-[11px] font-medium text-zinc-400">Total Keluar</p>
                  <p className="text-lg font-bold text-zinc-950 tabular-nums mt-1">
                    {formatRupiah(totalMonthAmount)}
                  </p>
                </div>
                <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs">
                  <p className="text-[11px] font-medium text-zinc-400">Jumlah Catatan</p>
                  <p className="text-lg font-bold text-zinc-950 tabular-nums mt-1">
                    {monthTransactions.length}{" "}
                    <span className="text-xs font-normal text-zinc-400">transaksi</span>
                  </p>
                </div>
              </div>

              {/* Grafik Batang Harian Minimalis */}
              <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold text-zinc-600">
                    Tren Pengeluaran Harian
                  </span>
                  <span className="text-[11px] text-zinc-400 tabular-nums">14 hari terakhir</span>
                </div>

                <div className="h-32 flex items-end justify-between gap-1.5 pt-2">
                  {dailyChartData.bars.map((bar) => {
                    const heightPct =
                      bar.amount > 0 ? Math.max(10, Math.round((bar.amount / dailyChartData.maxVal) * 100)) : 4;
                    return (
                      <div key={bar.day} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[14px] rounded-t-md transition-all ${
                              bar.amount > 0 ? "bg-zinc-900" : "bg-zinc-200"
                            }`}
                            title={`Tgl ${bar.day}: ${formatRupiah(bar.amount)}`}
                          />
                        </div>
                        <span className="text-[10px] text-zinc-400 tabular-nums">{bar.day}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Rincian Kategori */}
              <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-3">
                <span className="text-xs font-semibold text-zinc-600">Ringkasan Kategori</span>
                <div className="space-y-3">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="font-medium text-zinc-800">{cat.name}</span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <span className="font-semibold text-zinc-900">
                            {formatRupiah(cat.total)}
                          </span>
                          <span className="text-[11px] text-zinc-400 w-9 text-right">
                            {cat.pct.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* -------------------- TAB 3: PENGATURAN & REMINDER -------------------- */}
          {activeTab === "settings" && (
            <div className="space-y-5">
              <div className="pt-1">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-zinc-400">
                  Preferensi
                </p>
                <h2 className="text-xl font-bold tracking-tight text-zinc-950 mt-0.5">
                  Pengaturan PWA
                </h2>
              </div>

              {/* Card Smart Reminder iOS */}
              <div className="bg-white rounded-2xl p-4 border border-zinc-200/80 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-900 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">Smart Reminder Harian</p>
                      <p className="text-xs text-zinc-500 mt-0.5 leading-snug">
                        Kirim Web Push iOS hanya jika belum ada transaksi atau belum ditandai Zero-Spend.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setReminderEnabled((v) => !v);
                      showToast(!reminderEnabled ? "Pengingat diaktifkan" : "Pengingat dimatikan");
                    }}
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      reminderEnabled ? "bg-zinc-900" : "bg-zinc-300"
                    }`}
                    aria-label="Toggle Smart Reminder"
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        reminderEnabled ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-zinc-100">
                  <span className="text-xs font-medium text-zinc-600">Jadwal Pengecekan (WIB)</span>
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="text-base sm:text-sm font-semibold tabular-nums bg-zinc-100 rounded-lg px-2.5 py-1 text-zinc-900"
                  />
                </div>

                <button
                  onClick={handleSimulateSmartReminder}
                  className="w-full py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors touch-manipulation"
                >
                  Uji Simulasi Cron Reminder Sekarang
                </button>
              </div>

              {/* Info Syarat PWA iOS */}
              <div className="bg-zinc-100/90 rounded-2xl p-4 border border-zinc-200/80 space-y-2">
                <p className="text-xs font-semibold text-zinc-800">Checklist Wajib iOS Web Push</p>
                <ul className="text-xs text-zinc-600 space-y-1.5 list-disc pl-4">
                  <li>Buka URL HTTPS di Safari, pilih <strong>Share → Add to Home Screen</strong>.</li>
                  <li>Buka aplikasi dari ikon Home Screen (mode <code>standalone</code>).</li>
                  <li>Klik tombol aktivasi notifikasi agar prompt izin iOS muncul.</li>
                </ul>
              </div>
            </div>
          )}
        </main>

        {/* ================================================================ */}
        {/* BOTTOM NAVIGATION BAR + TOMBOL PIL "+ CATAT" ALA DIME            */}
        {/* ================================================================ */}
        <nav className="absolute bottom-0 inset-x-0 bg-white/90 backdrop-blur-md border-t border-zinc-200/80 px-6 pt-2.5 pb-[max(14px,env(safe-area-inset-bottom))] flex items-center justify-between z-20">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex flex-col items-center gap-1 min-w-[60px] touch-manipulation ${
              activeTab === "dashboard" ? "text-zinc-950" : "text-zinc-400"
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Beranda</span>
          </button>

          {/* Primary Pill Action Button */}
          <button
            onClick={openQuickAdd}
            className="inline-flex items-center gap-1.5 bg-zinc-950 text-white px-5 py-2.5 rounded-full shadow-lg shadow-zinc-900/20 hover:bg-zinc-800 active:scale-95 transition-all touch-manipulation -mt-2"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span className="text-xs font-semibold tracking-tight">Catat</span>
          </button>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab("report")}
              className={`flex flex-col items-center gap-1 touch-manipulation ${
                activeTab === "report" ? "text-zinc-950" : "text-zinc-400"
              }`}
            >
              <PieChart className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Laporan</span>
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`flex flex-col items-center gap-1 touch-manipulation ${
                activeTab === "settings" ? "text-zinc-950" : "text-zinc-400"
              }`}
            >
              <Settings className="w-5 h-5" />
              <span className="text-[10px] font-semibold">Atur</span>
            </button>
          </div>
        </nav>

        {/* ================================================================ */}
        {/* QUICK ADD BOTTOM SHEET (Ganti dengan Vaul/shadcn Drawer di prod) */}
        {/* ================================================================ */}
        {isDrawerOpen && (
          <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40 backdrop-blur-[1px]">
            <div className="bg-white rounded-t-[28px] px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl space-y-4">
              {/* Drag Handle */}
              <div className="flex items-center justify-between">
                <div className="w-8" />
                <div className="w-10 h-1 rounded-full bg-zinc-300" />
                <button
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-1.5 rounded-full bg-zinc-100 text-zinc-500 hover:text-zinc-900"
                  aria-label="Tutup form"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Display Nominal Besar */}
              <div className="text-center py-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Nominal Pengeluaran
                </p>
                <p className="text-4xl font-bold tracking-tight text-zinc-950 tabular-nums mt-1">
                  {formatRupiah(parseInt(amountDigits, 10))}
                </p>
              </div>

              {/* Pilihan Kategori Horizontal */}
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {CATEGORIES.map((cat) => {
                  const active = selectedCatId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCatId(cat.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all touch-manipulation ${
                        active
                          ? "bg-zinc-950 text-white border-zinc-950"
                          : "bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100"
                      }`}
                    >
                      <CategoryIcon icon={cat.icon} className="w-3.5 h-3.5" />
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Input Catatan (>=16px agar iOS tidak zoom) + Tanggal */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Catatan singkat (opsional)..."
                  className="flex-1 bg-zinc-100 rounded-xl px-3.5 py-2.5 text-base text-zinc-900 placeholder:text-zinc-400 outline-none focus:ring-2 focus:ring-zinc-900/15"
                />
                <label className="relative flex items-center justify-center bg-zinc-100 rounded-xl px-3 text-zinc-600">
                  <Calendar className="w-4 h-4" />
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    aria-label="Pilih tanggal"
                  />
                </label>
              </div>

              {/* Custom Numpad (0-9 + tombol pintas 000) */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "BACK"].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeypadPress(key)}
                    className="h-12 rounded-2xl bg-zinc-100 hover:bg-zinc-200 active:bg-zinc-300 text-lg font-semibold text-zinc-900 flex items-center justify-center tabular-nums touch-manipulation select-none transition-colors"
                  >
                    {key === "BACK" ? <Delete className="w-5 h-5" /> : key}
                  </button>
                ))}
              </div>

              {/* Tombol Simpan */}
              <button
                type="button"
                onClick={handleSaveTransaction}
                className="w-full h-12 rounded-2xl bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[0.99] transition-all touch-manipulation"
              >
                Simpan Pengeluaran
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* MODAL PREVIEW PDF + SIMULASI iOS SHARE SHEET                     */}
        {/* ================================================================ */}
        {isPdfPreviewOpen && (
          <div className="absolute inset-0 z-40 bg-black/50 backdrop-blur-[2px] flex flex-col justify-end p-3">
            <div className="bg-white rounded-3xl p-5 shadow-2xl max-h-[82%] flex flex-col">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                <div>
                  <p className="text-xs font-bold text-zinc-900">
                    Laporan_{currentMonth.key}.pdf
                  </p>
                  <p className="text-[11px] text-zinc-400">Pratinjau Dokumen Siap Bagikan</p>
                </div>
                <button
                  onClick={() => {
                    setIsPdfPreviewOpen(false);
                    setIsShareSheetOpen(false);
                  }}
                  className="p-1.5 rounded-full bg-zinc-100 text-zinc-500"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Miniatur Dokumen PDF */}
              <div className="flex-1 overflow-y-auto my-3 bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-[11px] space-y-3">
                <div className="flex items-start justify-between border-b border-zinc-200 pb-2.5">
                  <div>
                    <p className="font-bold text-zinc-900 text-xs">Laporan Pengeluaran</p>
                    <p className="text-zinc-500">{currentMonth.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-400">Total</p>
                    <p className="font-bold text-zinc-900 text-xs tabular-nums">
                      {formatRupiah(totalMonthAmount)}
                    </p>
                  </div>
                </div>

                {/* Tabel Ringkasan Kategori */}
                <div>
                  <p className="font-semibold text-zinc-700 mb-1">Ringkasan Kategori</p>
                  <div className="space-y-1">
                    {categoryBreakdown.map((c) => (
                      <div key={c.id} className="flex justify-between tabular-nums text-zinc-600">
                        <span>{c.name}</span>
                        <span>
                          {formatRupiah(c.total)} ({c.pct.toFixed(0)}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tabel Rincian Transaksi */}
                <div>
                  <p className="font-semibold text-zinc-700 mb-1">Rincian Transaksi</p>
                  <div className="space-y-1 border-t border-zinc-200 pt-1.5">
                    {monthTransactions.map((tx) => (
                      <div key={tx.id} className="flex justify-between gap-2 text-zinc-600">
                        <span className="truncate">
                          {tx.date.slice(5)} • {tx.note}
                        </span>
                        <span className="tabular-nums shrink-0 font-medium text-zinc-900">
                          {formatRupiah(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tombol Share iOS */}
              {!isShareSheetOpen ? (
                <button
                  onClick={() => setIsShareSheetOpen(true)}
                  className="w-full py-3 rounded-2xl bg-zinc-950 text-white text-xs font-semibold flex items-center justify-center gap-2 hover:bg-zinc-800"
                >
                  <Share className="w-4 h-4" />
                  Bagikan / Simpan via iOS Share Sheet
                </button>
              ) : (
                <div className="bg-zinc-100 rounded-2xl p-3 space-y-2 border border-zinc-200">
                  <p className="text-[11px] font-semibold text-zinc-600 text-center">
                    Simulasi iOS Web Share API
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => {
                        setIsShareSheetOpen(false);
                        setIsPdfPreviewOpen(false);
                        showToast("PDF disimpan ke iPhone Files");
                      }}
                      className="bg-white py-2.5 rounded-xl text-xs font-semibold text-zinc-900 border border-zinc-200 flex items-center justify-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save to Files
                    </button>
                    <button
                      onClick={() => {
                        setIsShareSheetOpen(false);
                        setIsPdfPreviewOpen(false);
                        showToast("PDF siap dikirim via WhatsApp");
                      }}
                      className="bg-white py-2.5 rounded-xl text-xs font-semibold text-zinc-900 border border-zinc-200 flex items-center justify-center gap-1.5"
                    >
                      <Share className="w-3.5 h-3.5" />
                      WhatsApp / Mail
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
