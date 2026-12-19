import React, { useState, useMemo, useEffect } from 'react';
import {
  Utensils,
  Coffee,
  Car,
  ShoppingBag,
  Receipt,
  HeartPulse,
  Package,
  Plus,
  ChevronLeft,
  ChevronRight,
  Home,
  BarChart3,
  Settings,
  Sparkles,
  Check,
  X,
  Delete,
  Calendar,
  FileText,
  Share,
  Download,
  Bell,
  Moon,
  Sun,
  RotateCcw,
  Trash2,
  Printer,
  Copy,
  Wifi,
  Battery,
  Signal,
  CheckCircle2,
  Info,
} from 'lucide-react';

// ============================================================================
// KONSTANTA & DATA SAMPEL REALISTIS
// ============================================================================

const TODAY_STR = '2026-12-18'; // Jumat, 18 Desember 2026

const CATEGORIES = [
  { id: 'makan', name: 'Makan', color: '#F97316', bgLight: '#FFF7ED', bgDark: 'rgba(249,115,22,0.16)', icon: Utensils },
  { id: 'kopi', name: 'Kopi/Jajan', color: '#A855F7', bgLight: '#FAF5FF', bgDark: 'rgba(168,85,247,0.16)', icon: Coffee },
  { id: 'transport', name: 'Transport', color: '#3B82F6', bgLight: '#EFF6FF', bgDark: 'rgba(59,130,246,0.16)', icon: Car },
  { id: 'belanja', name: 'Belanja', color: '#EC4899', bgLight: '#FDF2F8', bgDark: 'rgba(236,72,153,0.16)', icon: ShoppingBag },
  { id: 'tagihan', name: 'Tagihan', color: '#EF4444', bgLight: '#FEF2F2', bgDark: 'rgba(239,68,68,0.16)', icon: Receipt },
  { id: 'kesehatan', name: 'Kesehatan', color: '#10B981', bgLight: '#ECFDF5', bgDark: 'rgba(16,185,129,0.16)', icon: HeartPulse },
  { id: 'lainnya', name: 'Lainnya', color: '#64748B', bgLight: '#F8FAFC', bgDark: 'rgba(100,116,139,0.2)', icon: Package },
];

const INITIAL_TRANSACTIONS = [
  // Desember 2026 (Tanggal 18 sengaja kosong agar Banner Zero-Spend langsung tampil)
  { id: 'tx-1', date: '2026-12-17', categoryId: 'kopi', amount: 24000, note: 'Kopi Susu Gula Aren' },
  { id: 'tx-2', date: '2026-12-17', categoryId: 'makan', amount: 32000, note: 'Makan Siang Nasi Padang' },
  { id: 'tx-3', date: '2026-12-16', categoryId: 'transport', amount: 45000, note: 'Isi Bensin Pertamax' },
  { id: 'tx-4', date: '2026-12-16', categoryId: 'makan', amount: 48000, note: 'Sate Ayam + Lontong' },
  { id: 'tx-5', date: '2026-12-15', categoryId: 'transport', amount: 58000, note: 'GrabCar ke Kantor' },
  { id: 'tx-6', date: '2026-12-15', categoryId: 'kopi', amount: 28000, note: 'Matcha Latte Sore' },
  { id: 'tx-7', date: '2026-12-13', categoryId: 'belanja', amount: 285000, note: 'Belanja Bulanan Superindo' },
  { id: 'tx-8', date: '2026-12-12', categoryId: 'makan', amount: 115000, note: 'Makan Malam Ramen' },
  { id: 'tx-9', date: '2026-12-10', categoryId: 'kesehatan', amount: 65000, note: 'Vitamin C & Obat Flu' },
  { id: 'tx-10', date: '2026-12-05', categoryId: 'tagihan', amount: 420000, note: 'Tagihan Internet & Listrik' },
  { id: 'tx-11', date: '2026-12-01', categoryId: 'lainnya', amount: 75000, note: 'Potong Rambut' },

  // November 2026 (Untuk menguji navigasi ganti bulan)
  { id: 'tx-12', date: '2026-11-28', categoryId: 'makan', amount: 95000, note: 'Ayam Bakar & Es Teh' },
  { id: 'tx-13', date: '2026-11-25', categoryId: 'belanja', amount: 310000, note: 'Kebutuhan Rumah Tangga' },
  { id: 'tx-14', date: '2026-11-20', categoryId: 'transport', amount: 120000, note: 'Top Up E-Money & Tol' },
  { id: 'tx-15', date: '2026-11-14', categoryId: 'kopi', amount: 35000, note: 'Es Kopi & Croissant' },
  { id: 'tx-16', date: '2026-11-05', categoryId: 'tagihan', amount: 410000, note: 'Tagihan Internet & Listrik' },
];

const INITIAL_ZERO_SPEND_DATES = ['2026-12-14', '2026-12-11', '2026-12-08', '2026-11-22', '2026-11-18'];

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// ============================================================================
// HELPER FORMATTER
// ============================================================================

function formatRupiah(amount) {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(amount || 0));
}

function formatMonthLabel(yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function shiftMonth(yearMonth, delta) {
  const [y, m] = yearMonth.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

function formatDateGroupHeader(dateStr) {
  if (dateStr === TODAY_STR) return 'Hari Ini, 18 Des';
  if (dateStr === '2026-12-17') return 'Kemarin, 17 Des';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayName = DAY_NAMES[dt.getDay()];
  const shortMonth = MONTH_NAMES[m - 1].slice(0, 3);
  return `${dayName}, ${d} ${shortMonth}`;
}

function getDaysInMonth(yearMonth) {
  const [y, m] = yearMonth.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function getCategoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

// ============================================================================
// KOMPONEN UTAMA
// ============================================================================

export default function App() {
  // State UI & Navigasi
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'reports' | 'settings'
  const [activeMonth, setActiveMonth] = useState('2026-12');

  // State Data Aplikasi
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [zeroSpendDates, setZeroSpendDates] = useState(INITIAL_ZERO_SPEND_DATES);

  // State Interaksi Drawer & Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);

  // State Tooltip Interaktif
  const [hoveredCatId, setHoveredCatId] = useState(null);
  const [selectedBarDay, setSelectedBarDay] = useState(null);

  // State Pengaturan Reminder
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('20:30');

  // State Toast (ala Sonner) & Simulasi Push Notification iOS
  const [toast, setToast] = useState(null);
  const [iosPush, setIosPush] = useState(null);

  // State Form Quick Add Drawer
  const [amountInput, setAmountInput] = useState('0');
  const [formCategory, setFormCategory] = useState('kopi');
  const [formDate, setFormDate] = useState(TODAY_STR);
  const [formNote, setFormNote] = useState('');

  // Helper tampilkan Toast
  const showToast = (message) => {
    setToast(message);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (!iosPush) return;
    const t = setTimeout(() => setIosPush(null), 5000);
    return () => clearTimeout(t);
  }, [iosPush]);

  // ==========================================================================
  // DATA TERKALKULASI PER BULAN AKTIF
  // ==========================================================================

  const monthlyTransactions = useMemo(() => {
    return transactions
      .filter((tx) => tx.date.startsWith(activeMonth))
      .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));
  }, [transactions, activeMonth]);

  const monthlyTotal = useMemo(() => {
    return monthlyTransactions.reduce((sum, tx) => sum + tx.amount, 0);
  }, [monthlyTransactions]);

  // Pengelompokan transaksi per tanggal
  const groupedTransactions = useMemo(() => {
    const map = {};
    monthlyTransactions.forEach((tx) => {
      if (!map[tx.date]) map[tx.date] = { date: tx.date, items: [], subtotal: 0 };
      map[tx.date].items.push(tx);
      map[tx.date].subtotal += tx.amount;
    });
    return Object.values(map).sort((a, b) => (b.date > a.date ? 1 : -1));
  }, [monthlyTransactions]);

  // Agregasi per kategori (diurutkan terbesar)
  const categoryBreakdown = useMemo(() => {
    const map = {};
    monthlyTransactions.forEach((tx) => {
      if (!map[tx.categoryId]) {
        map[tx.categoryId] = { category: getCategoryById(tx.categoryId), total: 0, count: 0 };
      }
      map[tx.categoryId].total += tx.amount;
      map[tx.categoryId].count += 1;
    });
    return Object.values(map)
      .map((item) => ({
        ...item,
        percentage: monthlyTotal > 0 ? (item.total / monthlyTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [monthlyTransactions, monthlyTotal]);

  // Status Hari Ini (18 Des 2026) untuk Zero-Spend Banner
  const hasTodayTransaction = useMemo(() => {
    return transactions.some((tx) => tx.date === TODAY_STR);
  }, [transactions]);

  const isTodayZeroSpend = useMemo(() => {
    return zeroSpendDates.includes(TODAY_STR);
  }, [zeroSpendDates]);

  // Statistik Laporan Bulanan
  const monthlyStats = useMemo(() => {
    const daysCount = activeMonth === '2026-12' ? 18 : getDaysInMonth(activeMonth);
    const avgPerDay = daysCount > 0 ? monthlyTotal / daysCount : 0;
    const zeroSpendCount = zeroSpendDates.filter((d) => d.startsWith(activeMonth)).length;

    // Data grafik batang harian
    const totalDays = getDaysInMonth(activeMonth);
    const dailyTotals = Array.from({ length: totalDays }, (_, idx) => {
      const dayNum = idx + 1;
      const dateStr = `${activeMonth}-${String(dayNum).padStart(2, '0')}`;
      const sum = monthlyTransactions
        .filter((tx) => tx.date === dateStr)
        .reduce((acc, tx) => acc + tx.amount, 0);
      return { day: dayNum, dateStr, total: sum };
    });

    const maxDaily = Math.max(...dailyTotals.map((d) => d.total), 1);

    return {
      avgPerDay,
      txCount: monthlyTransactions.length,
      zeroSpendCount,
      dailyTotals,
      maxDaily,
    };
  }, [activeMonth, monthlyTotal, monthlyTransactions, zeroSpendDates]);

  // ==========================================================================
  // HANDLER INTERAKSI
  // ==========================================================================

  const handleMarkZeroSpend = () => {
    if (!zeroSpendDates.includes(TODAY_STR)) {
      setZeroSpendDates((prev) => [...prev, TODAY_STR]);
      showToast('Ditandai Zero-Spend • Reminder 20:30 dinonaktifkan');
    }
  };

  const handleCancelZeroSpend = () => {
    setZeroSpendDates((prev) => prev.filter((d) => d !== TODAY_STR));
    showToast('Status Zero-Spend dibatalkan');
  };

  const openQuickAdd = () => {
    setAmountInput('0');
    setFormCategory('kopi');
    setFormDate(activeMonth === '2026-12' ? TODAY_STR : `${activeMonth}-15`);
    setFormNote('');
    setIsAddOpen(true);
  };

  const handleNumpadPress = (key) => {
    if (key === 'backspace') {
      setAmountInput((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    setAmountInput((prev) => {
      if (prev.length >= 10) return prev; // Batas maksimal digit
      if (prev === '0') {
        return key === '000' || key === '0' ? '0' : key;
      }
      return prev + key;
    });
  };

  const handleSaveTransaction = () => {
    const numericAmount = parseInt(amountInput, 10);
    if (!numericAmount || numericAmount <= 0) {
      showToast('Masukkan nominal lebih dari Rp 0');
      return;
    }

    const cat = getCategoryById(formCategory);
    const newTx = {
      id: `tx-${Date.now()}`,
      date: formDate,
      categoryId: formCategory,
      amount: numericAmount,
      note: formNote.trim() || cat.name,
    };

    setTransactions((prev) => [newTx, ...prev]);

    // Jika transaksi ditambahkan di tanggal yang sebelumnya ditandai Zero-Spend, hapus flag-nya
    if (zeroSpendDates.includes(formDate)) {
      setZeroSpendDates((prev) => prev.filter((d) => d !== formDate));
    }

    // Pastikan bulan aktif mengikuti tanggal transaksi
    setActiveMonth(formDate.slice(0, 7));
    setIsAddOpen(false);
    showToast(`Tersimpan • ${formatRupiah(numericAmount)}`);
  };

  const handleDeleteTransaction = (id) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    setSelectedTx(null);
    showToast('Transaksi dihapus');
  };

  const handleTestIosReminder = () => {
    if (!reminderEnabled) {
      setIosPush({
        type: 'info',
        title: 'Pengingat Nonaktif',
        body: 'Aktifkan switch Smart Reminder terlebih dahulu untuk menguji notifikasi.',
      });
      return;
    }

    if (hasTodayTransaction) {
      setIosPush({
        type: 'skipped',
        title: 'Reminder Dilewati (Anti-Bising)',
        body: 'Kamu sudah mencatat pengeluaran hari ini. Notifikasi jam ' + reminderTime + ' WIB tidak dikirim.',
      });
      return;
    }

    if (isTodayZeroSpend) {
      setIosPush({
        type: 'skipped',
        title: 'Reminder Dilewati (Zero-Spend)',
        body: 'Hari ini ditandai tidak jajan. Notifikasi jam ' + reminderTime + ' WIB otomatis dibisukan.',
      });
      return;
    }

    setIosPush({
      type: 'push',
      title: 'Pengeluaran',
      body: 'Belum ada catatan pengeluaran hari ini. Lupa catat atau lagi hemat?',
    });
  };

  const handleResetDemo = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setZeroSpendDates(INITIAL_ZERO_SPEND_DATES);
    setActiveMonth('2026-12');
    setReminderEnabled(true);
    setReminderTime('20:30');
    showToast('Data demo berhasil dikembalikan');
  };

  const handleDownloadCSV = () => {
    const header = 'Tanggal,Kategori,Catatan,Nominal\n';
    const rows = monthlyTransactions
      .map((tx) => `${tx.date},"${getCategoryById(tx.categoryId).name}","${tx.note.replace(/"/g, '""')}",${tx.amount}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Laporan_Pengeluaran_${activeMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setIsShareSheetOpen(false);
    showToast(`File Laporan_${activeMonth}.csv diunduh`);
  };

  const handleCopySummary = () => {
    const lines = [
      `Laporan Pengeluaran — ${formatMonthLabel(activeMonth)}`,
      `Total: ${formatRupiah(monthlyTotal)} (${monthlyStats.txCount} transaksi)`,
      '',
      'Ringkasan Kategori:',
      ...categoryBreakdown.map(
        (c) => `- ${c.category.name}: ${formatRupiah(c.total)} (${c.percentage.toFixed(1)}%)`
      ),
    ].join('\n');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(lines).catch(() => {});
    }
    setIsShareSheetOpen(false);
    showToast('Ringkasan laporan disalin ke clipboard');
  };

  const handlePrintPdf = () => {
    setIsShareSheetOpen(false);
    setTimeout(() => {
      window.print();
    }, 150);
  };

  // ==========================================================================
  // STYLING TOKENS (LIGHT & DARK MODE ALA DIME)
  // ==========================================================================

  const theme = darkMode
    ? {
        outerBg: 'bg-zinc-950',
        appBg: 'bg-[#09090B] text-[#FAFAFA]',
        surface: 'bg-[#18181B]',
        surfaceHover: 'hover:bg-zinc-800/80',
        border: 'border-[#27272A]',
        textPrimary: 'text-[#FAFAFA]',
        textSecondary: 'text-[#A1A1AA]',
        ctaBtn: 'bg-[#FAFAFA] text-[#09090B] hover:bg-zinc-200',
        subtleBg: 'bg-zinc-900',
        pillBg: 'bg-zinc-800/90 text-zinc-200',
      }
    : {
        outerBg: 'bg-zinc-200/80',
        appBg: 'bg-[#FAFAFA] text-[#09090B]',
        surface: 'bg-[#FFFFFF]',
        surfaceHover: 'hover:bg-zinc-50',
        border: 'border-[#E4E4E7]',
        textPrimary: 'text-[#09090B]',
        textSecondary: 'text-[#71717A]',
        ctaBtn: 'bg-[#09090B] text-[#FAFAFA] hover:bg-zinc-800',
        subtleBg: 'bg-zinc-100',
        pillBg: 'bg-zinc-100 text-zinc-700',
      };

  return (
    <div className={`min-h-screen w-full flex flex-col items-center justify-center sm:py-6 sm:px-4 transition-colors duration-300 ${theme.outerBg}`}>
      {/* Style khusus print agar hanya preview A4 yang tercetak */}
      <style>{`
        .tabular-nums { font-variant-numeric: tabular-nums; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @media print {
          body * { visibility: hidden; }
          #printable-pdf-area, #printable-pdf-area * { visibility: visible; }
          #printable-pdf-area {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            padding: 24px !important;
          }
        }
      `}</style>

      {/* Tombol Toggle Tema di Luar Frame (Khusus Desktop) */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[400px] mb-3 px-2">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-semibold tracking-wide uppercase ${darkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
            PWA Prototype • Gaya Dime
          </span>
        </div>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
            darkMode
              ? 'bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-800'
              : 'bg-white border-zinc-300 text-zinc-700 hover:bg-zinc-50 shadow-xs'
          }`}
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {darkMode ? 'Mode Terang' : 'Mode Gelap'}
        </button>
      </div>

      {/* ==================================================================== */}
      {/* FRAME MOBILE BERGAYA IPHONE (Full-bleed di HP, Frame Elegan di Desktop) */}
      {/* ==================================================================== */}
      <div
        className={`relative w-full h-screen sm:h-[820px] sm:max-h-[90vh] sm:max-w-[400px] sm:rounded-[46px] sm:border-[8px] ${
          darkMode ? 'sm:border-zinc-800 sm:shadow-2xl sm:shadow-black/70' : 'sm:border-zinc-900 sm:shadow-2xl sm:shadow-zinc-900/20'
        } overflow-hidden flex flex-col transition-colors duration-300 ${theme.appBg}`}
      >
        {/* iOS Status Bar + Dynamic Island */}
        <div className={`relative z-30 shrink-0 px-6 pt-3 pb-2 flex items-center justify-between select-none ${theme.appBg}`}>
          <span className="text-[13px] font-semibold tracking-tight tabular-nums">20:26</span>
          {/* Dynamic Island */}
          <div className="hidden sm:block w-[96px] h-[24px] bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2.5" />
          <div className="flex items-center gap-1.5">
            <Signal className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            <Battery className="w-4 h-4" />
          </div>
        </div>

        {/* Simulasi Notifikasi Push iOS (Turun dari atas frame) */}
        {iosPush && (
          <div
            onClick={() => setIosPush(null)}
            className="absolute top-11 left-3 right-3 z-50 cursor-pointer animate-in fade-in slide-in-from-top-4 duration-300"
          >
            <div
              className={`rounded-2xl p-3.5 shadow-xl border backdrop-blur-xl flex items-start gap-3 ${
                darkMode
                  ? 'bg-zinc-900/95 border-zinc-700/80 text-zinc-100'
                  : 'bg-white/95 border-zinc-200 text-zinc-900'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                  iosPush.type === 'push'
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900'
                    : iosPush.type === 'skipped'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-zinc-500/15 text-zinc-500'
                }`}
              >
                {iosPush.type === 'skipped' ? <CheckCircle2 className="w-5 h-5" /> : <Bell className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold truncate">{iosPush.title}</p>
                  <span className="text-[10px] text-zinc-400 shrink-0">Sekarang</span>
                </div>
                <p className={`text-xs mt-0.5 leading-snug ${darkMode ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  {iosPush.body}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Toast Bergaya Sonner */}
        {toast && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 z-50 w-max max-w-[90%] pointer-events-none">
            <div
              className={`px-4 py-2 rounded-full text-xs font-medium shadow-lg border flex items-center gap-2 ${
                darkMode
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-200'
                  : 'bg-zinc-950 text-zinc-50 border-zinc-800'
              }`}
            >
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="tabular-nums">{toast}</span>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* AREA KONTEN SCROLLABLE */}
        {/* ================================================================== */}
        <div className="flex-1 overflow-y-auto no-scrollbar pb-28">
          {/* ==================== LAYAR 1: DASHBOARD ==================== */}
          {activeTab === 'dashboard' && (
            <div className="px-5 pt-2 space-y-5">
              {/* Navigasi Bulan */}
              <div className="flex items-center justify-between">
                <button
                  onClick={() => {
                    setActiveMonth((m) => shiftMonth(m, -1));
                    setHoveredCatId(null);
                  }}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${theme.subtleBg} ${theme.textSecondary} hover:${theme.textPrimary}`}
                  aria-label="Bulan sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold tracking-tight">{formatMonthLabel(activeMonth)}</span>
                <button
                  onClick={() => {
                    setActiveMonth((m) => shiftMonth(m, 1));
                    setHoveredCatId(null);
                  }}
                  className={`p-2 rounded-full transition-colors cursor-pointer ${theme.subtleBg} ${theme.textSecondary} hover:${theme.textPrimary}`}
                  aria-label="Bulan berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Total Pengeluaran & Stacked Bar Kategori */}
              <div className="text-center space-y-3 pt-1">
                <div>
                  <p className={`text-[11px] font-medium uppercase tracking-widest ${theme.textSecondary}`}>
                    Total Pengeluaran
                  </p>
                  <h1 className="text-3xl font-bold tracking-tight tabular-nums mt-1">
                    {formatRupiah(monthlyTotal)}
                  </h1>
                </div>

                {/* Stacked Bar Horizontal Ala Dime */}
                <div className="space-y-2 pt-1">
                  <div className={`w-full h-2.5 rounded-full overflow-hidden flex gap-[2px] p-[1px] ${theme.subtleBg}`}>
                    {categoryBreakdown.length > 0 ? (
                      categoryBreakdown.map((item) => {
                        const isHovered = hoveredCatId === item.category.id;
                        return (
                          <button
                            key={item.category.id}
                            type="button"
                            onMouseEnter={() => setHoveredCatId(item.category.id)}
                            onMouseLeave={() => setHoveredCatId(null)}
                            onClick={() =>
                              setHoveredCatId((prev) => (prev === item.category.id ? null : item.category.id))
                            }
                            style={{
                              width: `${Math.max(item.percentage, 3)}%`,
                              backgroundColor: item.category.color,
                              opacity: hoveredCatId && !isHovered ? 0.35 : 1,
                            }}
                            className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-200 cursor-pointer"
                            title={`${item.category.name}: ${formatRupiah(item.total)}`}
                          />
                        );
                      })
                    ) : (
                      <div className="w-full h-full rounded-full bg-zinc-300/40 dark:bg-zinc-800" />
                    )}
                  </div>

                  {/* Tooltip interaktif saat segmen disentuh/hover */}
                  <div className="h-5 flex items-center justify-center">
                    {hoveredCatId ? (
                      (() => {
                        const activeItem = categoryBreakdown.find((c) => c.category.id === hoveredCatId);
                        if (!activeItem) return null;
                        return (
                          <div className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: activeItem.category.color }}
                            />
                            <span>{activeItem.category.name}</span>
                            <span className={theme.textSecondary}>•</span>
                            <span>{formatRupiah(activeItem.total)}</span>
                            <span className={theme.textSecondary}>({activeItem.percentage.toFixed(0)}%)</span>
                          </div>
                        );
                      })()
                    ) : (
                      <p className={`text-[11px] ${theme.textSecondary}`}>
                        {categoryBreakdown.length > 0
                          ? 'Ketuk bilah warna untuk rincian kategori'
                          : 'Belum ada transaksi di bulan ini'}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Banner Kontekstual Zero-Spend Day (Hanya muncul di Des 2026 saat 18 Des kosong) */}
              {activeMonth === '2026-12' && !hasTodayTransaction && (
                <div>
                  {!isTodayZeroSpend ? (
                    <div
                      className={`rounded-2xl p-4 border flex items-center justify-between gap-3 transition-all ${theme.surface} ${theme.border}`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold">Belum ada catatan hari ini</p>
                        <p className={`text-[11px] ${theme.textSecondary}`}>Jumat, 18 Des 2026</p>
                      </div>
                      <button
                        onClick={handleMarkZeroSpend}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-transform active:scale-95 cursor-pointer ${theme.ctaBtn}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Tidak Jajan Hari Ini
                      </button>
                    </div>
                  ) : (
                    <div
                      className={`rounded-2xl px-4 py-3 border flex items-center justify-between gap-2 ${
                        darkMode
                          ? 'bg-emerald-950/30 border-emerald-900/60 text-emerald-300'
                          : 'bg-emerald-50/90 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        <p className="text-[11px] font-medium leading-snug">
                          Hari ini ditandai <span className="font-semibold">Zero-Spend</span> (Reminder jam {reminderTime} dinonaktifkan)
                        </p>
                      </div>
                      <button
                        onClick={handleCancelZeroSpend}
                        className="text-[11px] font-semibold underline underline-offset-2 shrink-0 opacity-80 hover:opacity-100 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Daftar Transaksi Dikelompokkan per Tanggal */}
              <div className="space-y-4">
                {groupedTransactions.length === 0 ? (
                  <div className={`rounded-2xl p-8 text-center border border-dashed ${theme.border}`}>
                    <p className={`text-sm font-medium ${theme.textSecondary}`}>Belum ada transaksi</p>
                    <p className={`text-xs mt-1 ${theme.textSecondary}`}>
                      Tekan tombol <span className="font-semibold">+</span> di bawah untuk mulai mencatat.
                    </p>
                  </div>
                ) : (
                  groupedTransactions.map((group) => (
                    <div key={group.date} className="space-y-2">
                      {/* Header Grup Tanggal + Sub-total Harian */}
                      <div className="flex items-center justify-between px-1">
                        <span className={`text-xs font-semibold ${theme.textSecondary}`}>
                          {formatDateGroupHeader(group.date)}
                        </span>
                        <span className={`text-xs font-semibold tabular-nums ${theme.textSecondary}`}>
                          {formatRupiah(group.subtotal)}
                        </span>
                      </div>

                      {/* Kartu Transaksi */}
                      <div className={`rounded-2xl border overflow-hidden divide-y ${theme.surface} ${theme.border} ${darkMode ? 'divide-zinc-800/80' : 'divide-zinc-100'}`}>
                        {group.items.map((tx) => {
                          const cat = getCategoryById(tx.categoryId);
                          const IconComp = cat.icon;
                          return (
                            <button
                              key={tx.id}
                              onClick={() => setSelectedTx(tx)}
                              className={`w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${theme.surfaceHover}`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: darkMode ? cat.bgDark : cat.bgLight,
                                    color: cat.color,
                                  }}
                                >
                                  <IconComp className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium truncate">{tx.note}</p>
                                  <p className={`text-[11px] ${theme.textSecondary}`}>{cat.name}</p>
                                </div>
                              </div>
                              <span className="text-sm font-semibold tabular-nums shrink-0">
                                {formatRupiah(tx.amount)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ==================== LAYAR 3: LAPORAN BULANAN ==================== */}
          {activeTab === 'reports' && (
            <div className="px-5 pt-2 space-y-5">
              {/* Header Bulan */}
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold tracking-tight">Laporan</h2>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setActiveMonth((m) => shiftMonth(m, -1));
                      setSelectedBarDay(null);
                    }}
                    className={`p-1.5 rounded-full cursor-pointer ${theme.subtleBg} ${theme.textSecondary}`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold px-2 min-w-[105px] text-center">
                    {formatMonthLabel(activeMonth)}
                  </span>
                  <button
                    onClick={() => {
                      setActiveMonth((m) => shiftMonth(m, 1));
                      setSelectedBarDay(null);
                    }}
                    className={`p-1.5 rounded-full cursor-pointer ${theme.subtleBg} ${theme.textSecondary}`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 4 Kartu Ringkasan Statistik */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className={`rounded-2xl p-3.5 border ${theme.surface} ${theme.border}`}>
                  <p className={`text-[11px] font-medium ${theme.textSecondary}`}>Total Pengeluaran</p>
                  <p className="text-base font-bold tabular-nums mt-1">{formatRupiah(monthlyTotal)}</p>
                </div>
                <div className={`rounded-2xl p-3.5 border ${theme.surface} ${theme.border}`}>
                  <p className={`text-[11px] font-medium ${theme.textSecondary}`}>Rata-rata / Hari</p>
                  <p className="text-base font-bold tabular-nums mt-1">{formatRupiah(monthlyStats.avgPerDay)}</p>
                </div>
                <div className={`rounded-2xl p-3.5 border ${theme.surface} ${theme.border}`}>
                  <p className={`text-[11px] font-medium ${theme.textSecondary}`}>Total Transaksi</p>
                  <p className="text-base font-bold tabular-nums mt-1">{monthlyStats.txCount} kali</p>
                </div>
                <div className={`rounded-2xl p-3.5 border ${theme.surface} ${theme.border}`}>
                  <p className={`text-[11px] font-medium ${theme.textSecondary}`}>Hari Zero-Spend</p>
                  <p className="text-base font-bold tabular-nums mt-1 text-emerald-500">
                    {monthlyStats.zeroSpendCount} hari
                  </p>
                </div>
              </div>

              {/* Grafik Batang Pengeluaran Harian Ala Dime */}
              <div className={`rounded-2xl p-4 border space-y-3 ${theme.surface} ${theme.border}`}>
                <div className="flex items-center justify-between">
                  <p className={`text-xs font-semibold ${theme.textSecondary}`}>Pengeluaran Harian</p>
                  {selectedBarDay ? (
                    <span className="text-xs font-semibold tabular-nums">
                      Tgl {selectedBarDay.day}: {formatRupiah(selectedBarDay.total)}
                    </span>
                  ) : (
                    <span className={`text-[11px] ${theme.textSecondary}`}>Ketuk batang untuk detail</span>
                  )}
                </div>

                <div className="h-28 flex items-end gap-[3px] pt-2">
                  {monthlyStats.dailyTotals.map((d) => {
                    const heightPct = d.total > 0 ? Math.max((d.total / monthlyStats.maxDaily) * 100, 8) : 4;
                    const isPeak = d.total > 0 && d.total === monthlyStats.maxDaily;
                    const isSelected = selectedBarDay?.day === d.day;
                    return (
                      <button
                        key={d.day}
                        type="button"
                        onClick={() => setSelectedBarDay(d)}
                        onMouseEnter={() => setSelectedBarDay(d)}
                        className="flex-1 h-full flex items-end justify-center group cursor-pointer"
                        title={`Tgl ${d.day}: ${formatRupiah(d.total)}`}
                      >
                        <div
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-t-full transition-all duration-200 ${
                            isSelected
                              ? 'bg-orange-500'
                              : isPeak
                              ? darkMode
                                ? 'bg-zinc-100'
                                : 'bg-zinc-900'
                              : d.total > 0
                              ? darkMode
                                ? 'bg-zinc-600 group-hover:bg-zinc-400'
                                : 'bg-zinc-400 group-hover:bg-zinc-600'
                              : darkMode
                              ? 'bg-zinc-800/70'
                              : 'bg-zinc-200/80'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className={`flex justify-between text-[10px] tabular-nums ${theme.textSecondary}`}>
                  <span>1</span>
                  <span>10</span>
                  <span>20</span>
                  <span>{monthlyStats.dailyTotals.length}</span>
                </div>
              </div>

              {/* Ringkasan per Kategori */}
              <div className="space-y-2.5">
                <p className={`text-xs font-semibold px-1 ${theme.textSecondary}`}>Ringkasan Kategori</p>
                <div className={`rounded-2xl border p-3.5 space-y-3.5 ${theme.surface} ${theme.border}`}>
                  {categoryBreakdown.length === 0 ? (
                    <p className={`text-xs text-center py-4 ${theme.textSecondary}`}>Tidak ada data kategori.</p>
                  ) : (
                    categoryBreakdown.map((item) => {
                      const IconComp = item.category.icon;
                      return (
                        <div key={item.category.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: darkMode ? item.category.bgDark : item.category.bgLight,
                                  color: item.category.color,
                                }}
                              >
                                <IconComp className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate">{item.category.name}</p>
                                <p className={`text-[10px] ${theme.textSecondary}`}>{item.count} transaksi</p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs font-semibold tabular-nums">{formatRupiah(item.total)}</p>
                              <p className={`text-[10px] tabular-nums ${theme.textSecondary}`}>
                                {item.percentage.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                          {/* Progress bar tipis */}
                          <div className={`w-full h-1.5 rounded-full overflow-hidden ${theme.subtleBg}`}>
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${item.percentage}%`,
                                backgroundColor: item.category.color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Tombol Export Laporan PDF */}
              <button
                onClick={() => setIsPdfPreviewOpen(true)}
                className={`w-full py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer ${theme.ctaBtn}`}
              >
                <FileText className="w-4 h-4" />
                Export Laporan PDF
              </button>
            </div>
          )}

          {/* ==================== LAYAR 4: PENGATURAN ==================== */}
          {activeTab === 'settings' && (
            <div className="px-5 pt-2 space-y-5">
              <h2 className="text-lg font-bold tracking-tight">Pengaturan</h2>

              {/* Kartu Smart Reminder iOS */}
              <div className={`rounded-2xl border p-4 space-y-4 ${theme.surface} ${theme.border}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4" />
                      <p className="text-sm font-semibold">Smart Reminder Harian</p>
                    </div>
                    <p className={`text-xs leading-relaxed ${theme.textSecondary}`}>
                      Kirim Web Push iOS hanya jika belum ada catatan atau belum ditandai Zero-Spend.
                    </p>
                  </div>
                  <button
                    onClick={() => setReminderEnabled(!reminderEnabled)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      reminderEnabled ? 'bg-emerald-500' : darkMode ? 'bg-zinc-700' : 'bg-zinc-300'
                    }`}
                    aria-label="Toggle Smart Reminder"
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        reminderEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Pemilih Jam Pengingat */}
                <div className={`flex items-center justify-between pt-3 border-t ${theme.border}`}>
                  <span className={`text-xs font-medium ${theme.textSecondary}`}>Jam Pengingat (WIB)</span>
                  <select
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    disabled={!reminderEnabled}
                    className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border outline-none tabular-nums ${theme.subtleBg} ${theme.border} disabled:opacity-40`}
                  >
                    <option value="19:30">19:30 WIB</option>
                    <option value="20:00">20:00 WIB</option>
                    <option value="20:30">20:30 WIB</option>
                    <option value="21:00">21:00 WIB</option>
                    <option value="21:30">21:30 WIB</option>
                  </select>
                </div>

                {/* Tombol Uji Notifikasi iOS */}
                <button
                  onClick={handleTestIosReminder}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                    darkMode
                      ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 text-zinc-100'
                      : 'bg-zinc-100 border-zinc-200 hover:bg-zinc-200 text-zinc-900'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5" />
                  Uji Notifikasi Reminder iOS
                </button>
              </div>

              {/* Kartu Tampilan & Data */}
              <div className={`rounded-2xl border divide-y overflow-hidden ${theme.surface} ${theme.border} ${darkMode ? 'divide-zinc-800' : 'divide-zinc-100'}`}>
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    <span className="text-sm font-medium">Mode Gelap</span>
                  </div>
                  <button
                    onClick={() => setDarkMode(!darkMode)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      darkMode ? 'bg-zinc-100' : 'bg-zinc-300'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full shadow-xs transition-transform ${
                        darkMode ? 'translate-x-5 bg-zinc-900' : 'translate-x-0 bg-white'
                      }`}
                    />
                  </button>
                </div>

                <button
                  onClick={handleResetDemo}
                  className={`w-full p-4 flex items-center justify-between text-left transition-colors cursor-pointer ${theme.surfaceHover}`}
                >
                  <div className="flex items-center gap-2.5 text-red-500">
                    <RotateCcw className="w-4 h-4" />
                    <span className="text-sm font-medium">Reset Data Demo</span>
                  </div>
                  <span className={`text-[11px] ${theme.textSecondary}`}>Kembalikan awal</span>
                </button>
              </div>

              {/* Info PWA */}
              <div className={`rounded-2xl p-3.5 border flex items-start gap-2.5 ${theme.subtleBg} ${theme.border}`}>
                <Info className={`w-4 h-4 shrink-0 mt-0.5 ${theme.textSecondary}`} />
                <p className={`text-[11px] leading-relaxed ${theme.textSecondary}`}>
                  Prototipe PWA ini dirancang khusus untuk mode <strong>Add to Home Screen</strong> di Safari iOS 16.4+ dengan dukungan Web Push & iOS Share Sheet.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ================================================================== */}
        {/* BOTTOM NAVIGATION (3 TAB) + TOMBOL '+' PIL MONOKROM */}
        {/* ================================================================== */}
        <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none">
          {/* Tombol '+' Pil Mengambang di Tengah Bawah */}
          <div className="flex justify-center mb-2 pointer-events-auto">
            <button
              onClick={openQuickAdd}
              className={`h-12 px-7 rounded-full shadow-lg flex items-center gap-1.5 font-semibold text-sm transition-transform active:scale-95 cursor-pointer ${theme.ctaBtn}`}
              aria-label="Tambah Pengeluaran"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Catat</span>
            </button>
          </div>

          {/* Bar Navigasi 3 Tab */}
          <div
            className={`pointer-events-auto border-t backdrop-blur-xl px-6 pt-2 pb-5 sm:pb-4 flex items-center justify-around ${
              darkMode ? 'bg-[#09090B]/90 border-zinc-800/80' : 'bg-[#FAFAFA]/90 border-zinc-200/80'
            }`}
          >
            {[
              { id: 'dashboard', label: 'Transaksi', icon: Home },
              { id: 'reports', label: 'Laporan', icon: BarChart3 },
              { id: 'settings', label: 'Pengaturan', icon: Settings },
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-colors cursor-pointer ${
                    isActive ? theme.textPrimary : theme.textSecondary
                  }`}
                >
                  <IconComp className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                  <span className="text-[10px] font-semibold">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Home Indicator iOS */}
          <div className="hidden sm:flex justify-center pb-1.5 -mt-2.5 pointer-events-none">
            <div className={`w-32 h-1 rounded-full ${darkMode ? 'bg-zinc-700' : 'bg-zinc-300'}`} />
          </div>
        </div>

        {/* ================================================================== */}
        {/* LAYAR 2: BOTTOM SHEET QUICK ADD (ALA VAUL iOS) + CUSTOM NUMPAD */}
        {/* ================================================================== */}
        {isAddOpen && (
          <div className="absolute inset-0 z-40 flex flex-col justify-end">
            {/* Backdrop */}
            <div
              onClick={() => setIsAddOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity"
            />

            {/* Sheet Container */}
            <div
              className={`relative z-10 rounded-t-[28px] border-t pt-3 pb-6 px-5 space-y-4 shadow-2xl animate-in slide-in-from-bottom duration-200 ${theme.surface} ${theme.border}`}
            >
              {/* Handle Bar & Close */}
              <div className="relative flex items-center justify-center">
                <div className={`w-10 h-1 rounded-full ${darkMode ? 'bg-zinc-700' : 'bg-zinc-300'}`} />
                <button
                  onClick={() => setIsAddOpen(false)}
                  className={`absolute right-0 p-1.5 rounded-full cursor-pointer ${theme.subtleBg} ${theme.textSecondary}`}
                  aria-label="Tutup"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Display Nominal Besar */}
              <div className="text-center py-1">
                <p className={`text-[11px] font-medium uppercase tracking-wider ${theme.textSecondary}`}>
                  Nominal Pengeluaran
                </p>
                <div className="text-4xl font-bold tracking-tight tabular-nums mt-1 transition-all">
                  {formatRupiah(parseInt(amountInput, 10) || 0)}
                </div>
              </div>

              {/* Pilihan Kategori Horizontal Scrollable */}
              <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5 -mx-1 px-1">
                {CATEGORIES.map((cat) => {
                  const IconComp = cat.icon;
                  const isSelected = formCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFormCategory(cat.id)}
                      style={
                        isSelected
                          ? { backgroundColor: cat.color, borderColor: cat.color, color: '#FFFFFF' }
                          : undefined
                      }
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        isSelected ? 'shadow-xs scale-[1.02]' : `${theme.subtleBg} ${theme.border} ${theme.textSecondary}`
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              {/* Baris Tanggal & Catatan (Font 16px anti-zoom Safari iOS) */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={formNote}
                  onChange={(e) => setFormNote(e.target.value)}
                  placeholder="Tambah catatan... misal: Kopi susu"
                  className={`flex-1 min-w-0 text-base px-3.5 py-2.5 rounded-xl border outline-none transition-colors ${
                    darkMode
                      ? 'bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400'
                  }`}
                />
                <div className="relative shrink-0">
                  <select
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className={`text-xs font-semibold pl-7 pr-2.5 py-3 rounded-xl border outline-none appearance-none cursor-pointer ${
                      darkMode ? 'bg-zinc-900 border-zinc-800 text-zinc-200' : 'bg-zinc-50 border-zinc-200 text-zinc-800'
                    }`}
                  >
                    <option value={TODAY_STR}>Hari Ini</option>
                    <option value="2026-12-17">Kemarin</option>
                    <option value="2026-12-16">16 Des</option>
                    <option value="2026-12-15">15 Des</option>
                  </select>
                  <Calendar className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${theme.textSecondary}`} />
                </div>
              </div>

              {/* Custom Numpad Built-in (Grid 3 Kolom) */}
              <div className="grid grid-cols-3 gap-2 select-none">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'backspace'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleNumpadPress(key)}
                    style={{ touchAction: 'manipulation' }}
                    className={`h-12 rounded-xl font-semibold text-lg tabular-nums flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                      darkMode
                        ? 'bg-zinc-800/80 hover:bg-zinc-800 text-zinc-100'
                        : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-900'
                    }`}
                  >
                    {key === 'backspace' ? <Delete className="w-5 h-5" /> : key}
                  </button>
                ))}
              </div>

              {/* Tombol Simpan Pengeluaran */}
              <button
                type="button"
                onClick={handleSaveTransaction}
                className={`w-full py-3.5 rounded-2xl font-semibold text-sm transition-transform active:scale-[0.98] cursor-pointer ${theme.ctaBtn}`}
              >
                Simpan Pengeluaran
              </button>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* MODAL DETAIL & HAPUS TRANSAKSI */}
        {/* ================================================================== */}
        {selectedTx && (
          <div className="absolute inset-0 z-40 flex items-end justify-center">
            <div onClick={() => setSelectedTx(null)} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
            <div className={`relative z-10 w-full rounded-t-[28px] border-t p-5 pb-7 space-y-4 ${theme.surface} ${theme.border}`}>
              <div className="flex items-center justify-between">
                <span className={`text-xs font-semibold ${theme.textSecondary}`}>Detail Transaksi</span>
                <button
                  onClick={() => setSelectedTx(null)}
                  className={`p-1.5 rounded-full cursor-pointer ${theme.subtleBg} ${theme.textSecondary}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {(() => {
                const cat = getCategoryById(selectedTx.categoryId);
                const IconComp = cat.icon;
                return (
                  <div className="flex items-center gap-3.5">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: darkMode ? cat.bgDark : cat.bgLight, color: cat.color }}
                    >
                      <IconComp className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-bold truncate">{selectedTx.note}</p>
                      <p className={`text-xs ${theme.textSecondary}`}>
                        {cat.name} • {formatDateGroupHeader(selectedTx.date)}
                      </p>
                    </div>
                    <p className="text-lg font-bold tabular-nums">{formatRupiah(selectedTx.amount)}</p>
                  </div>
                );
              })()}
              <button
                onClick={() => handleDeleteTransaction(selectedTx.id)}
                className="w-full py-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Hapus Transaksi
              </button>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* MODAL PREVIEW LAPORAN PDF (LEMBAHAN A4 BERSIH) */}
        {/* ================================================================== */}
        {isPdfPreviewOpen && (
          <div className="absolute inset-0 z-40 flex flex-col bg-black/70 backdrop-blur-xs">
            {/* Header Modal */}
            <div className="px-4 py-3 flex items-center justify-between text-white shrink-0">
              <span className="text-xs font-semibold">Preview Laporan PDF</span>
              <button
                onClick={() => {
                  setIsPdfPreviewOpen(false);
                  setIsShareSheetOpen(false);
                }}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Lembar Kertas A4 Putih */}
            <div className="flex-1 overflow-y-auto px-4 pb-4 no-scrollbar">
              <div
                id="printable-pdf-area"
                className="bg-white text-zinc-900 rounded-xl p-5 shadow-xl space-y-5 text-[11px]"
              >
                {/* Header Laporan */}
                <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">
                      Laporan Pengeluaran
                    </p>
                    <h3 className="text-base font-bold mt-0.5">{formatMonthLabel(activeMonth)}</h3>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-500">Total Pengeluaran</p>
                    <p className="text-base font-bold tabular-nums">{formatRupiah(monthlyTotal)}</p>
                  </div>
                </div>

                {/* Tabel Ringkasan Kategori */}
                <div className="space-y-1.5">
                  <p className="font-bold text-zinc-700 uppercase text-[10px] tracking-wider">
                    Ringkasan per Kategori
                  </p>
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                        <th className="py-1.5 font-semibold">Kategori</th>
                        <th className="py-1.5 font-semibold text-right">Porsi</th>
                        <th className="py-1.5 font-semibold text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {categoryBreakdown.map((c) => (
                        <tr key={c.category.id}>
                          <td className="py-1.5 font-medium">{c.category.name}</td>
                          <td className="py-1.5 text-right tabular-nums text-zinc-500">
                            {c.percentage.toFixed(1)}%
                          </td>
                          <td className="py-1.5 text-right font-semibold tabular-nums">
                            {formatRupiah(c.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tabel Rincian Transaksi */}
                <div className="space-y-1.5">
                  <p className="font-bold text-zinc-700 uppercase text-[10px] tracking-wider">
                    Rincian Transaksi ({monthlyTransactions.length})
                  </p>
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500 text-left">
                        <th className="py-1.5 font-semibold">Tgl</th>
                        <th className="py-1.5 font-semibold">Catatan</th>
                        <th className="py-1.5 font-semibold text-right">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {monthlyTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-1.5 tabular-nums text-zinc-500 whitespace-nowrap pr-2">
                            {tx.date.slice(8, 10)}/{tx.date.slice(5, 7)}
                          </td>
                          <td className="py-1.5 pr-2">
                            <span className="font-medium">{tx.note}</span>
                            <span className="text-zinc-400 ml-1">({getCategoryById(tx.categoryId).name})</span>
                          </td>
                          <td className="py-1.5 text-right font-semibold tabular-nums whitespace-nowrap">
                            {formatRupiah(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer Aksi Share Sheet */}
            <div className="p-4 bg-zinc-950/90 border-t border-zinc-800 shrink-0">
              <button
                onClick={() => setIsShareSheetOpen(true)}
                className="w-full py-3.5 rounded-2xl bg-white text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <Share className="w-4 h-4" />
                Simpan / Bagikan (iOS Share Sheet)
              </button>
            </div>

            {/* Simulasi iOS Share Sheet */}
            {isShareSheetOpen && (
              <div className="absolute inset-0 z-50 flex flex-col justify-end">
                <div onClick={() => setIsShareSheetOpen(false)} className="absolute inset-0 bg-black/50" />
                <div
                  className={`relative z-10 rounded-t-[26px] p-5 pb-7 space-y-3 border-t ${theme.surface} ${theme.border}`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-red-500/15 text-red-500 flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">Laporan_{activeMonth}.pdf</p>
                        <p className={`text-[10px] ${theme.textSecondary}`}>Dokumen PDF • Siap dibagikan</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsShareSheetOpen(false)}
                      className={`p-1.5 rounded-full cursor-pointer ${theme.subtleBg} ${theme.textSecondary}`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={handlePrintPdf}
                      className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${theme.subtleBg}`}
                    >
                      <span>Cetak / Simpan sebagai PDF</span>
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleDownloadCSV}
                      className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${theme.subtleBg}`}
                    >
                      <span>Unduh Data Mentah (.CSV)</span>
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleCopySummary}
                      className={`w-full px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer ${theme.subtleBg}`}
                    >
                      <span>Salin Ringkasan Teks</span>
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}