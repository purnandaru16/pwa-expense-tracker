import type { Category } from "@/lib/types";

export type Locale = "id" | "en";

export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE_NAME = "catatuang_locale";
export const LOCALE_STORAGE_KEY = "catatuang_locale_v1";

export function normalizeLocale(value?: string | null): Locale {
  return value === "en" ? "en" : "id";
}

const DEFAULT_CATEGORY_EN_MAP: Record<string, string> = {
  "Makan & Minum": "Food & Drink",
  "Kopi & Jajan": "Coffee & Snacks",
  Transportasi: "Transport",
  "Belanja Harian": "Groceries",
  "Tagihan & Rutin": "Bills & Utilities",
  Lainnya: "Others",
};

export function localizeCategoryName(
  category: Pick<Category, "user_id" | "name">,
  locale: Locale
): string {
  if (locale === "en" && category.user_id === null) {
    return DEFAULT_CATEGORY_EN_MAP[category.name] ?? category.name;
  }
  return category.name;
}

export function getReminderPushPayload(locale: Locale): {
  title: string;
  body: string;
  url: string;
} {
  if (locale === "en") {
    return {
      title: "CatatUang",
      body: "No expenses logged today yet. Forgot to record or saving up?",
      url: "/",
    };
  }
  return {
    title: "CatatUang",
    body: "Belum ada catatan pengeluaran hari ini. Lupa catat atau lagi hemat?",
    url: "/",
  };
}

export interface TranslationDict {
  nav: {
    ariaLabel: string;
    expenses: string;
    pockets: string;
    reports: string;
    settings: string;
    addPill: string;
    addAriaLabel: string;
  };
  common: {
    prevMonth: string;
    nextMonth: string;
    resetFilter: string;
    cancel: string;
    done: string;
    save: string;
    saving: string;
    edit: string;
    delete: string;
    deleting: string;
    close: string;
    defaultBadge: string;
    demoBadge: string;
  };
  categoryBar: {
    hint: string;
    emptyMonth: string;
    reportHint: string;
  };
  dashboard: {
    totalSpending: string;
    noRecordToday: string;
    zeroSpendBtn: string;
    zeroSpendActivePrefix: string;
    zeroSpendActiveLabel: string;
    zeroSpendActiveSuffix: string;
    emptyCategory: string;
    emptyMonth: string;
    showAllTx: string;
    emptyHintPrefix: string;
    emptyHintSuffix: string;
    allPockets: string;
    noPocket: string;
  };
  quickAdd: {
    editTitle: string;
    createTitle: string;
    srDescription: string;
    closeAria: string;
    notePlaceholder: string;
    pickDateAria: string;
    deleteDigitAria: string;
    saveChanges: string;
    saveExpense: string;
    noPocket: string;
  };
  detailDrawer: {
    title: string;
    srDescription: string;
    closeAria: string;
  };
  reports: {
    title: string;
    totalSpending: string;
    avgPerDay: string;
    totalTransactions: string;
    zeroSpendDays: string;
    timesUnit: (count: number) => string;
    daysUnit: (count: number) => string;
    dailySpending: string;
    tapBarHint: string;
    dayPrefix: (day: number) => string;
    categorySummary: string;
    noCategoryData: string;
    txCountLabel: (count: number) => string;
    pocketSummary: string;
    pocketAllocated: string;
    pocketRemaining: string;
    pocketOver: string;
    monthShare: string;
    noPocketSpending: string;
    tapPocketToFilter: string;
  };
  exportPdf: {
    button: string;
    previewTitle: string;
    closePreviewAria: string;
    filenamePrefix: string;
    csvFilenamePrefix: string;
    docHeader: string;
    docSubtitle: string;
    totalLabel: string;
    totalIncomeLabel: string;
    avgPerDay: string;
    transactionsLabel: string;
    zeroSpendLabel: string;
    pocketSection: string;
    colPocket: string;
    colBudget: string;
    colSpent: string;
    colRemaining: string;
    colUsed: string;
    filterPocketLabel: (name: string) => string;
    pocketOverviewLine: (
      income: string,
      allocated: string,
      unassignedLabel: string,
      unassignedAmount: string
    ) => string;
    carryOverBreakdown: (allocated: string, carryOver: string) => string;
    carryOverBreakdownNeg: (allocated: string, carryOverAbs: string) => string;
    categorySection: string;
    noDataThisMonth: string;
    colCategory: string;
    colTx: string;
    colShare: string;
    colAmount: string;
    detailSection: (count: number) => string;
    noTransactions: string;
    colDate: string;
    colNote: string;
    moreTxNote: (count: number) => string;
    preparing: string;
    shareOrSave: string;
    downloadCsv: string;
    copySummary: string;
    csvHeader: string;
    csvHeaderWithPocket: string;
    pdfReadyToast: string;
    pdfSavedToast: (filename: string) => string;
    pdfFailedToast: string;
    csvDownloadedToast: (filename: string) => string;
    summaryCopiedToast: string;
    copyFailedToast: string;
    shareTitle: (monthLabel: string) => string;
    shareText: (monthLabel: string, total: string) => string;
    summaryTitle: (monthLabel: string) => string;
    summaryTotal: (total: string, count: number) => string;
    summaryAvg: (avg: string) => string;
    summaryZero: (days: number) => string;
    summaryPocketHeading: string;
    summaryPocketLine: (
      name: string,
      spent: string,
      available: string,
      statusLabel: string,
      remainingAbs: string
    ) => string;
    summaryUnassignedPocketLine: (
      label: string,
      spent: string,
      countLabel: string
    ) => string;
    summaryPocketBudget: (
      available: string,
      spent: string,
      statusLabel: string,
      remainingAbs: string
    ) => string;
    summaryCatHeading: string;
    footerMadeWith: string;
    footerPage: (page: number, totalPages: number) => string;
  };
  installCard: {
    installedTitle: string;
    installedIos: string;
    installedAndroid: string;
    installedOther: string;
    standaloneBadge: string;
    promptTitle: string;
    promptDescPrefix: string;
    promptShortcutAdd: string;
    promptDescMiddle: string;
    promptShortcutReports: string;
    promptOpening: string;
    promptButton: string;
    manualTitle: string;
    manualIosPrefix: string;
    manualIosAction: string;
    manualIosSuffix: string;
    manualAndroidPrefix: string;
    manualAndroidAction: string;
    manualAndroidSuffix: string;
    manualOther: string;
  };
  push: {
    title: string;
    description: string;
    toggleAria: string;
    demoNote: string;
    iosInstallWarningPrefix: string;
    iosInstallWarningAction: string;
    iosConnected: string;
    androidConnected: string;
    scheduleLabel: string;
    scheduleAria: string;
    testBtn: string;
    nowLabel: string;
    closePreviewAria: string;
    previewOffTitle: string;
    previewOffBody: string;
    previewSkippedTxTitle: (time: string) => string;
    previewSkippedTxBody: string;
    previewSkippedZeroTitle: (time: string) => string;
    previewSkippedZeroBody: string;
    demoOnToast: string;
    demoOffToast: string;
    unsupportedToast: string;
    iosNonStandaloneToast: string;
    permissionDeniedToast: string;
    missingVapidToast: string;
    noPushManagerToast: string;
    saveFailedToast: string;
    enabledToast: string;
    enableErrorToast: string;
    disabledToast: string;
    disableErrorToast: string;
  };
  settings: {
    title: string;
    manageCategories: string;
    addCategory: string;
    editCategoryAria: (name: string) => string;
    appearanceAndAccount: string;
    darkMode: string;
    darkModeAria: string;
    language: string;
    languageChangedToast: string;
    connectedAccount: string;
    supabaseUserFallback: string;
    cloudBadge: string;
    signOut: string;
    currentStorage: string;
    localDemoStorage: string;
    offlineBadge: string;
    supabaseLoginPage: string;
    open: string;
    resetDemo: string;
    restoreInitial: string;
    pwaGuideTitle: string;
    pwaGuideAndroidPrefix: string;
    pwaGuideAndroidBody1: string;
    pwaGuideAndroidBtn: string;
    pwaGuideAndroidBody2: string;
    pwaGuideAndroidMenu: string;
    pwaGuideAndroidBody3: string;
    pwaGuideIosPrefix: string;
    pwaGuideIosBody1: string;
    pwaGuideIosAction: string;
    pwaGuideIosBody2: string;
    pwaGuideTogglePrefix: string;
    pwaGuideToggleName: string;
    pwaGuideToggleSuffix: string;
    catDrawerEditTitle: string;
    catDrawerAddTitle: string;
    catDrawerDesc: string;
    closeCatDrawerAria: string;
    catNameLabel: string;
    catNamePlaceholder: string;
    catIconLabel: string;
    pickIconAria: (iconKey: string) => string;
    catColorLabel: string;
    pickColorAria: (hex: string) => string;
    saveCategory: string;
    deleteCategory: string;
  };
  login: {
    subtitle: string;
    supabaseMissingTitle: string;
    supabaseMissingDescBefore: string;
    supabaseMissingDescMid: string;
    supabaseMissingDescAfter: string;
    continueDemo: string;
    signInTab: string;
    signUpTab: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    processing: string;
    signInBtn: string;
    signUpBtn: string;
    footerNote: string;
    signInFailed: string;
    signInSuccess: string;
    signUpFailed: string;
    checkEmailSuccess: string;
    accountCreatedSuccess: string;
  };
  toasts: {
    appInstalled: string;
    amountRequired: string;
    txSaved: (amount: string) => string;
    txSaveFailed: string;
    txUpdated: string;
    txUpdateFailed: string;
    txDeleted: string;
    txDeleteFailed: string;
    zeroSpendMarked: string;
    zeroSpendMarkFailed: string;
    zeroSpendUnmarked: string;
    zeroSpendUnmarkFailed: string;
    catNameRequired: string;
    catCreated: (name: string) => string;
    catCreateFailed: string;
    catUpdated: string;
    catUpdateFailed: string;
    catDeactivated: string;
    catDeleted: string;
    catDeleteFailed: string;
    demoReset: string;
    pocketNameRequired: string;
    pocketCreated: (name: string) => string;
    pocketCreateFailed: string;
    pocketUpdated: string;
    pocketUpdateFailed: string;
    pocketArchived: string;
    pocketDeleted: string;
    pocketDeleteFailed: string;
    allocationSaved: string;
    allocationSaveFailed: string;
    allocationsCopied: (count: number) => string;
    allocationsCopyEmpty: string;
    allocationsCopyFailed: string;
    incomeAmountRequired: string;
    incomeSourceRequired: string;
    incomeSaved: (amount: string) => string;
    incomeSaveFailed: string;
    incomeUpdated: string;
    incomeUpdateFailed: string;
    incomeDeleted: string;
    incomeDeleteFailed: string;
  };
  pockets: {
    title: string;
    unassignedLabel: string;
    overAllocatedLabel: string;
    totalIncomeLabel: string;
    allocatedLabel: string;
    addIncomeBtn: string;
    copyPrevMonthBtn: string;
    sectionTitle: string;
    addPocketBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    rolloverBadge: string;
    resetBadge: string;
    archivedBadge: string;
    remainingLabel: string;
    overBudgetLabel: string;
    spentOfLabel: (spent: string, available: string) => string;
    carryOverLabel: (amount: string) => string;
    setAllocationBtn: string;
    noPocketCardTitle: string;
    noPocketCardDesc: (count: number) => string;
    // Income Drawer
    incomeDrawerTitle: string;
    incomeDrawerDesc: string;
    incomeAmountLabel: string;
    incomeSourceLabel: string;
    incomeSourcePlaceholder: string;
    incomeNotePlaceholder: string;
    incomeSaveBtn: string;
    incomeUpdateBtn: string;
    incomeListTitle: string;
    incomeEmpty: string;
    incomeNewBtn: string;
    // Pocket Form Drawer
    pocketAddTitle: string;
    pocketEditTitle: string;
    pocketDrawerDesc: string;
    pocketNameLabel: string;
    pocketNamePlaceholder: string;
    pocketIconLabel: string;
    pocketColorLabel: string;
    rolloverLabel: string;
    rolloverDesc: string;
    pocketSaveBtn: string;
    pocketDeleteBtn: string;
    // Allocation Drawer
    allocDrawerTitle: string;
    allocDrawerDesc: (monthLabel: string) => string;
    allocRemainingHint: (amount: string) => string;
    fillRemainingBtn: string;
    clearZeroBtn: string;
    allocSaveBtn: string;
    // Detail Drawer
    detailEditPocket: string;
    detailSetAlloc: string;
    detailAllocated: string;
    detailCarryOver: string;
    detailSpent: string;
    detailRemaining: string;
    detailTxTitle: string;
    detailEmptyTx: string;
    detailAddTxBtn: string;
  };
}

export const translations: Record<Locale, TranslationDict> = {
  id: {
    nav: {
      ariaLabel: "Navigasi Utama",
      expenses: "Transaksi",
      pockets: "Kantong",
      reports: "Laporan",
      settings: "Pengaturan",
      addPill: "Catat",
      addAriaLabel: "Catat Pengeluaran Baru",
    },
    common: {
      prevMonth: "Bulan sebelumnya",
      nextMonth: "Bulan berikutnya",
      resetFilter: "Reset filter",
      cancel: "Batal",
      done: "Selesai",
      save: "Simpan",
      saving: "Menyimpan...",
      edit: "Edit",
      delete: "Hapus",
      deleting: "Menghapus...",
      close: "Tutup",
      defaultBadge: "Default",
      demoBadge: "Mode Demo Lokal",
    },
    categoryBar: {
      hint: "Ketuk bilah warna untuk rincian & filter",
      emptyMonth: "Belum ada transaksi di bulan ini",
      reportHint: "Proporsi pengeluaran per kategori",
    },
    dashboard: {
      totalSpending: "Total Pengeluaran",
      noRecordToday: "Belum ada catatan hari ini",
      zeroSpendBtn: "Tidak Jajan (Rp 0)",
      zeroSpendActivePrefix: "Hari ini ditandai",
      zeroSpendActiveLabel: "Zero-Spend Day",
      zeroSpendActiveSuffix: "(reminder dilewati)",
      emptyCategory: "Tidak ada transaksi untuk kategori ini",
      emptyMonth: "Belum ada transaksi bulan ini",
      showAllTx: "Tampilkan semua transaksi",
      emptyHintPrefix: "Tekan tombol",
      emptyHintSuffix: "di bawah untuk mulai mencatat.",
      allPockets: "Semua",
      noPocket: "Tanpa Kantong",
    },
    quickAdd: {
      editTitle: "Edit Pengeluaran",
      createTitle: "Nominal Pengeluaran",
      srDescription:
        "Masukkan nominal pengeluaran menggunakan numpad, pilih kategori, catatan, dan tanggal.",
      closeAria: "Tutup form",
      notePlaceholder: "Catatan singkat... (opsional)",
      pickDateAria: "Pilih tanggal",
      deleteDigitAria: "Hapus digit",
      saveChanges: "Simpan Perubahan",
      saveExpense: "Simpan Transaksi",
      noPocket: "Tanpa Kantong",
    },
    detailDrawer: {
      title: "Detail Transaksi",
      srDescription: "Lihat rincian, ubah, atau hapus transaksi terpilih.",
      closeAria: "Tutup detail",
    },
    reports: {
      title: "Laporan",
      totalSpending: "Total Pengeluaran",
      avgPerDay: "Rata-rata / Hari",
      totalTransactions: "Total Transaksi",
      zeroSpendDays: "Hari Zero-Spend",
      timesUnit: (count) => `${count} kali`,
      daysUnit: (count) => `${count} hari`,
      dailySpending: "Pengeluaran Harian",
      tapBarHint: "Ketuk batang untuk detail",
      dayPrefix: (day) => `Tgl ${day}`,
      categorySummary: "Ringkasan Kategori",
      noCategoryData: "Tidak ada data kategori untuk bulan ini.",
      txCountLabel: (count) => `${count} transaksi`,
      pocketSummary: "Ringkasan Kantong",
      pocketAllocated: "Anggaran",
      pocketRemaining: "Sisa Kantong",
      pocketOver: "Melebihi Anggaran",
      monthShare: "Porsi Bulan Ini",
      noPocketSpending: "Pengeluaran Tanpa Kantong",
      tapPocketToFilter: "Ketuk kantong untuk filter",
    },
    exportPdf: {
      button: "Export Laporan PDF",
      previewTitle: "Pratinjau Laporan PDF",
      closePreviewAria: "Tutup pratinjau PDF",
      filenamePrefix: "Laporan_Pengeluaran",
      csvFilenamePrefix: "Laporan_Pengeluaran",
      docHeader: "CATATUANG • LAPORAN PENGELUARAN",
      docSubtitle: "Laporan Pengeluaran",
      totalLabel: "Total Pengeluaran",
      totalIncomeLabel: "Total Pemasukan",
      avgPerDay: "Rata-rata / Hari",
      transactionsLabel: "Total Transaksi",
      zeroSpendLabel: "Hari Zero-Spend",
      pocketSection: "RINGKASAN KANTONG",
      colPocket: "Kantong",
      colBudget: "Anggaran",
      colSpent: "Terpakai",
      colRemaining: "Sisa",
      colUsed: "Pakai",
      filterPocketLabel: (name) => `Kantong: ${name}`,
      pocketOverviewLine: (income, allocated, unassignedLabel, unassignedAmount) =>
        `Pemasukan: ${income} • Dialokasikan: ${allocated} • ${unassignedLabel}: ${unassignedAmount}`,
      carryOverBreakdown: (allocated, carryOver) =>
        `Alokasi ${allocated} + Sisa bln lalu ${carryOver}`,
      carryOverBreakdownNeg: (allocated, carryOverAbs) =>
        `Alokasi ${allocated} - Defisit bln lalu ${carryOverAbs}`,
      categorySection: "RINGKASAN PER KATEGORI",
      noDataThisMonth: "Belum ada data bulan ini.",
      colCategory: "Kategori",
      colTx: "Transaksi",
      colShare: "Porsi",
      colAmount: "Nominal",
      detailSection: (count) => `RINCIAN TRANSAKSI (${count})`,
      noTransactions: "Belum ada transaksi.",
      colDate: "Tgl",
      colNote: "Catatan",
      moreTxNote: (count) => `+ ${count} transaksi lainnya akan tercetak di PDF.`,
      preparing: "Menyiapkan PDF...",
      shareOrSave: "Bagikan / Simpan PDF",
      downloadCsv: "Unduh CSV",
      copySummary: "Salin Ringkasan",
      csvHeader: "Tanggal,Kategori,Catatan,Nominal\n",
      csvHeaderWithPocket: "Tanggal,Kategori,Kantong,Catatan,Nominal\n",
      pdfReadyToast: "PDF siap dibagikan",
      pdfSavedToast: (filename) => `${filename} berhasil diunduh`,
      pdfFailedToast: "Gagal membuat file PDF",
      csvDownloadedToast: (filename) => `${filename} diunduh`,
      summaryCopiedToast: "Ringkasan disalin ke clipboard",
      copyFailedToast: "Tidak dapat menyalin teks",
      shareTitle: (monthLabel) => `Laporan Pengeluaran ${monthLabel}`,
      shareText: (monthLabel, total) =>
        `Ringkasan pengeluaran ${monthLabel}: ${total}`,
      summaryTitle: (monthLabel) => `Laporan Pengeluaran — ${monthLabel}`,
      summaryTotal: (total, count) => `Total: ${total} (${count} transaksi)`,
      summaryAvg: (avg) => `Rata-rata/hari: ${avg}`,
      summaryZero: (days) => `Hari Zero-Spend: ${days} hari`,
      summaryPocketHeading: "Ringkasan Kantong:",
      summaryPocketLine: (name, spent, available, statusLabel, remainingAbs) =>
        `- ${name}: ${spent} / ${available} (${statusLabel} ${remainingAbs})`,
      summaryUnassignedPocketLine: (label, spent, countLabel) =>
        `- ${label}: ${spent} (${countLabel})`,
      summaryPocketBudget: (available, spent, statusLabel, remainingAbs) =>
        `Anggaran: ${available} | Terpakai: ${spent} | ${statusLabel}: ${remainingAbs}`,
      summaryCatHeading: "Ringkasan Kategori:",
      footerMadeWith: "Dibuat dengan CatatUang PWA",
      footerPage: (page, totalPages) => `Halaman ${page} / ${totalPages}`,
    },
    installCard: {
      installedTitle: "Aplikasi Terpasang",
      installedIos: "Berjalan dari Home Screen iPhone",
      installedAndroid: "Berjalan dari layar utama Android",
      installedOther: "Berjalan dalam mode aplikasi penuh",
      standaloneBadge: "Standalone",
      promptTitle: "Pasang CatatUang di Perangkat",
      promptDescPrefix: "Akses cepat layar penuh dari layar utama dengan pintasan",
      promptShortcutAdd: "Catat",
      promptDescMiddle: "&",
      promptShortcutReports: "Laporan",
      promptOpening: "Membuka prompt...",
      promptButton: "Install Aplikasi",
      manualTitle: "Install ke Layar Utama",
      manualIosPrefix: "Di Safari, ketuk",
      manualIosAction: "Share → Add to Home Screen",
      manualIosSuffix: "untuk membuka mode layar penuh & notifikasi.",
      manualAndroidPrefix: "Di Chrome Android, ketuk menu",
      manualAndroidAction: "⋮ → Install app / Tambahkan ke layar utama",
      manualAndroidSuffix: "untuk memasang CatatUang.",
      manualOther:
        "Buka di Chrome/Edge (Android/Desktop) atau Safari (iPhone) untuk memasang CatatUang sebagai aplikasi layar penuh.",
    },
    push: {
      title: "Smart Reminder Harian",
      description:
        "Kirim Web Push hanya jika belum ada transaksi atau belum ditandai Zero-Spend hari ini.",
      toggleAria: "Toggle Smart Reminder",
      demoNote:
        "Mode Demo Lokal — toggle & tombol uji menjalankan simulasi logika anti-bising.",
      iosInstallWarningPrefix: "Untuk Web Push di iOS 16.4+, instal dulu via Safari →",
      iosInstallWarningAction: "Share → Add to Home Screen",
      iosConnected: "Terhubung di iOS Home Screen (Standalone Mode).",
      androidConnected: "Aktif di Android (Web Push).",
      scheduleLabel: "Jadwal Pengingat (WIB)",
      scheduleAria: "Jadwal pengingat",
      testBtn: "Uji Smart Reminder Sekarang",
      nowLabel: "Sekarang",
      closePreviewAria: "Tutup pratinjau notifikasi",
      previewOffTitle: "Pengingat Nonaktif",
      previewOffBody:
        "Aktifkan switch Smart Reminder terlebih dahulu untuk menguji logika reminder.",
      previewSkippedTxTitle: (time) => `Cron ${time} WIB — Dilewati`,
      previewSkippedTxBody:
        "Kamu sudah mencatat pengeluaran hari ini. Notifikasi tidak dikirim (anti-bising).",
      previewSkippedZeroTitle: (time) => `Cron ${time} WIB — Dilewati`,
      previewSkippedZeroBody:
        "Hari ini ditandai Zero-Spend Day. Notifikasi otomatis dibisukan.",
      demoOnToast: "Smart Reminder (Simulasi) aktif",
      demoOffToast: "Smart Reminder dinonaktifkan",
      unsupportedToast: "Browser ini belum mendukung Web Push Notification.",
      iosNonStandaloneToast:
        "Tambahkan ke Home Screen terlebih dahulu via Safari → Share → Add to Home Screen.",
      permissionDeniedToast: "Izin notifikasi ditolak di pengaturan perangkat.",
      missingVapidToast: "NEXT_PUBLIC_VAPID_PUBLIC_KEY belum dikonfigurasi.",
      noPushManagerToast: "Perangkat tidak mendukung PushManager.",
      saveFailedToast: "Gagal menyimpan langganan notifikasi.",
      enabledToast: "Smart Reminder harian diaktifkan",
      enableErrorToast: "Gagal mengaktifkan notifikasi push.",
      disabledToast: "Smart Reminder dinonaktifkan",
      disableErrorToast: "Gagal menonaktifkan notifikasi push.",
    },
    settings: {
      title: "Pengaturan",
      manageCategories: "Kelola Kategori",
      addCategory: "Tambah",
      editCategoryAria: (name) => `Edit kategori ${name}`,
      appearanceAndAccount: "Tampilan & Akun",
      darkMode: "Mode Gelap",
      darkModeAria: "Toggle Mode Gelap",
      language: "Bahasa",
      languageChangedToast: "Bahasa diubah ke Indonesia",
      connectedAccount: "Akun Terhubung",
      supabaseUserFallback: "Pengguna Supabase",
      cloudBadge: "Cloud",
      signOut: "Keluar Akun",
      currentStorage: "Penyimpanan Saat Ini",
      localDemoStorage: "Local Storage (Demo)",
      offlineBadge: "Offline",
      supabaseLoginPage: "Halaman Login Supabase",
      open: "Buka",
      resetDemo: "Reset Data Demo",
      restoreInitial: "Kembalikan awal",
      pwaGuideTitle: "Panduan PWA & Notifikasi",
      pwaGuideAndroidPrefix: "Android (Chrome):",
      pwaGuideAndroidBody1: "ketuk tombol",
      pwaGuideAndroidBtn: "Install Aplikasi",
      pwaGuideAndroidBody2: "di atas atau menu",
      pwaGuideAndroidMenu: "⋮ → Install app",
      pwaGuideAndroidBody3: ". Tekan lama ikon aplikasi untuk pintasan",
      pwaGuideIosPrefix: "iPhone (Safari iOS 16.4+):",
      pwaGuideIosBody1: "pilih",
      pwaGuideIosAction: "Share → Add to Home Screen",
      pwaGuideIosBody2: ", lalu buka dari ikon Home Screen (mode",
      pwaGuideTogglePrefix: "Aktifkan toggle",
      pwaGuideToggleName: "Smart Reminder Harian",
      pwaGuideToggleSuffix: "di atas agar izin notifikasi perangkat muncul.",
      catDrawerEditTitle: "Edit Kategori",
      catDrawerAddTitle: "Tambah Kategori",
      catDrawerDesc: "Pilih nama, ikon, dan warna aksen kategori.",
      closeCatDrawerAria: "Tutup form kategori",
      catNameLabel: "Nama Kategori",
      catNamePlaceholder: "Misal: Kesehatan, Hiburan...",
      catIconLabel: "Ikon",
      pickIconAria: (iconKey) => `Pilih ikon ${iconKey}`,
      catColorLabel: "Warna",
      pickColorAria: (hex) => `Pilih warna ${hex}`,
      saveCategory: "Simpan Kategori",
      deleteCategory: "Hapus Kategori",
    },
    login: {
      subtitle: "Pencatat pengeluaran harian minimalis ala Dime",
      supabaseMissingTitle: "Supabase Belum Dikonfigurasi",
      supabaseMissingDescBefore: "Isi",
      supabaseMissingDescMid: "dan",
      supabaseMissingDescAfter:
        "untuk mengaktifkan sinkronisasi cloud & auth.",
      continueDemo: "Lanjutkan dalam Mode Demo Lokal",
      signInTab: "Masuk",
      signUpTab: "Daftar",
      emailLabel: "Email",
      emailPlaceholder: "kamu@email.com",
      passwordLabel: "Password",
      passwordPlaceholder: "Minimal 6 karakter",
      processing: "Memproses...",
      signInBtn: "Masuk",
      signUpBtn: "Buat Akun",
      footerNote:
        "Data pengeluaran pribadi dilindungi Supabase Auth & Row Level Security.",
      signInFailed: "Gagal masuk",
      signInSuccess: "Berhasil masuk",
      signUpFailed: "Gagal mendaftar",
      checkEmailSuccess: "Cek email kamu untuk verifikasi akun.",
      accountCreatedSuccess: "Akun berhasil dibuat",
    },
    toasts: {
      appInstalled: "CatatUang berhasil dipasang!",
      amountRequired: "Masukkan nominal lebih dari Rp 0",
      txSaved: (amount) => `Tersimpan • ${amount}`,
      txSaveFailed: "Gagal menyimpan transaksi",
      txUpdated: "Perubahan disimpan",
      txUpdateFailed: "Gagal memperbarui transaksi",
      txDeleted: "Transaksi dihapus",
      txDeleteFailed: "Gagal menghapus transaksi",
      zeroSpendMarked: "Ditandai tidak jajan • Reminder dilewati",
      zeroSpendMarkFailed: "Gagal menandai hari tidak jajan",
      zeroSpendUnmarked: "Status Zero-Spend dibatalkan",
      zeroSpendUnmarkFailed: "Gagal membatalkan status Zero-Spend",
      catNameRequired: "Nama kategori wajib diisi",
      catCreated: (name) => `Kategori "${name}" ditambahkan`,
      catCreateFailed: "Gagal menambah kategori",
      catUpdated: "Kategori diperbarui",
      catUpdateFailed: "Gagal memperbarui kategori",
      catDeactivated: "Kategori dinonaktifkan (masih dipakai transaksi)",
      catDeleted: "Kategori dihapus",
      catDeleteFailed: "Gagal menghapus kategori",
      demoReset: "Data demo berhasil dikembalikan",
      pocketNameRequired: "Nama kantong wajib diisi",
      pocketCreated: (name) => `Kantong "${name}" dibuat`,
      pocketCreateFailed: "Gagal membuat kantong",
      pocketUpdated: "Kantong diperbarui",
      pocketUpdateFailed: "Gagal memperbarui kantong",
      pocketArchived: "Kantong dinonaktifkan (masih memiliki riwayat)",
      pocketDeleted: "Kantong dihapus",
      pocketDeleteFailed: "Gagal menghapus kantong",
      allocationSaved: "Alokasi kantong disimpan",
      allocationSaveFailed: "Gagal menyimpan alokasi kantong",
      allocationsCopied: (count) => `Alokasi ${count} kantong disalin dari bulan lalu`,
      allocationsCopyEmpty: "Belum ada alokasi di bulan sebelumnya",
      allocationsCopyFailed: "Gagal menyalin alokasi bulan lalu",
      incomeAmountRequired: "Masukkan nominal pemasukan lebih dari Rp 0",
      incomeSourceRequired: "Sumber pemasukan wajib diisi",
      incomeSaved: (amount) => `Pemasukan tersimpan • ${amount}`,
      incomeSaveFailed: "Gagal menyimpan pemasukan",
      incomeUpdated: "Pemasukan diperbarui",
      incomeUpdateFailed: "Gagal memperbarui pemasukan",
      incomeDeleted: "Pemasukan dihapus",
      incomeDeleteFailed: "Gagal menghapus pemasukan",
    },
    pockets: {
      title: "Kantong Budget",
      unassignedLabel: "Belum Dialokasikan",
      overAllocatedLabel: "Melebihi Pemasukan",
      totalIncomeLabel: "Total Pemasukan",
      allocatedLabel: "Dialokasikan",
      addIncomeBtn: "Pemasukan",
      copyPrevMonthBtn: "Salin Bulan Lalu",
      sectionTitle: "Daftar Kantong",
      addPocketBtn: "Tambah Kantong",
      emptyTitle: "Belum ada kantong budget",
      emptyDesc:
        "Buat kantong seperti Kantong Harian, Rumah Tangga, atau Tabungan untuk memecah pemasukan bulanan.",
      rolloverBadge: "Rollover",
      resetBadge: "Reset",
      archivedBadge: "Nonaktif",
      remainingLabel: "Sisa",
      overBudgetLabel: "Lebih",
      spentOfLabel: (spent, available) => `${spent} dari ${available}`,
      carryOverLabel: (amount) => `Sisa bln lalu: ${amount}`,
      setAllocationBtn: "Alokasi",
      noPocketCardTitle: "Pengeluaran Tanpa Kantong",
      noPocketCardDesc: (count) => `${count} transaksi belum masuk kantong`,
      incomeDrawerTitle: "Kelola Pemasukan",
      incomeDrawerDesc:
        "Catat pemasukan bulan ini untuk dipecah ke masing-masing kantong budget.",
      incomeAmountLabel: "Nominal Pemasukan",
      incomeSourceLabel: "Sumber",
      incomeSourcePlaceholder: "Misal: Gaji, Bonus, Freelance...",
      incomeNotePlaceholder: "Catatan... (opsional)",
      incomeSaveBtn: "Simpan Pemasukan",
      incomeUpdateBtn: "Simpan Perubahan",
      incomeListTitle: "Daftar Pemasukan Bulan Ini",
      incomeEmpty: "Belum ada pemasukan di bulan ini.",
      incomeNewBtn: "Tambah Baru",
      pocketAddTitle: "Tambah Kantong Budget",
      pocketEditTitle: "Edit Kantong Budget",
      pocketDrawerDesc: "Atur nama, ikon, warna, dan perilaku sisa saldo bulanan.",
      pocketNameLabel: "Nama Kantong",
      pocketNamePlaceholder: "Misal: Kantong Harian, Rumah, Anak...",
      pocketIconLabel: "Ikon",
      pocketColorLabel: "Warna",
      rolloverLabel: "Bawa sisa ke bulan depan",
      rolloverDesc:
        "OFF = reset tiap bulan (default). ON = sisa bulan lalu otomatis menambah saldo bulan berikutnya.",
      pocketSaveBtn: "Simpan Kantong",
      pocketDeleteBtn: "Hapus Kantong",
      allocDrawerTitle: "Atur Alokasi",
      allocDrawerDesc: (monthLabel) => `Pecahan anggaran untuk ${monthLabel}`,
      allocRemainingHint: (amount) => `Belum dialokasikan: ${amount}`,
      fillRemainingBtn: "Isi Sisa",
      clearZeroBtn: "Rp 0",
      allocSaveBtn: "Simpan Alokasi",
      detailEditPocket: "Edit Kantong",
      detailSetAlloc: "Alokasi",
      detailAllocated: "Alokasi",
      detailCarryOver: "Sisa Bln Lalu",
      detailSpent: "Terpakai",
      detailRemaining: "Sisa Kantong",
      detailTxTitle: "Transaksi Kantong Ini",
      detailEmptyTx: "Belum ada pengeluaran di kantong ini pada bulan ini.",
      detailAddTxBtn: "Catat di Kantong Ini",
    },
  },
  en: {
    nav: {
      ariaLabel: "Main Navigation",
      expenses: "Expenses",
      pockets: "Pockets",
      reports: "Reports",
      settings: "Settings",
      addPill: "Add",
      addAriaLabel: "Add New Expense",
    },
    common: {
      prevMonth: "Previous month",
      nextMonth: "Next month",
      resetFilter: "Reset filter",
      cancel: "Cancel",
      done: "Done",
      save: "Save",
      saving: "Saving...",
      edit: "Edit",
      delete: "Delete",
      deleting: "Deleting...",
      close: "Close",
      defaultBadge: "Default",
      demoBadge: "Local Demo Mode",
    },
    categoryBar: {
      hint: "Tap a color bar for details & filter",
      emptyMonth: "No expenses this month yet",
      reportHint: "Spending breakdown by category",
    },
    dashboard: {
      totalSpending: "Total Spending",
      noRecordToday: "No expenses logged today",
      zeroSpendBtn: "Zero-Spend (Rp 0)",
      zeroSpendActivePrefix: "Today is marked",
      zeroSpendActiveLabel: "Zero-Spend Day",
      zeroSpendActiveSuffix: "(reminder skipped)",
      emptyCategory: "No transactions for this category",
      emptyMonth: "No expenses this month yet",
      showAllTx: "Show all transactions",
      emptyHintPrefix: "Tap the",
      emptyHintSuffix: "button below to start tracking.",
      allPockets: "All",
      noPocket: "No Pocket",
    },
    quickAdd: {
      editTitle: "Edit Expense",
      createTitle: "Expense Amount",
      srDescription:
        "Enter the expense amount using the numpad, choose category, note, and date.",
      closeAria: "Close form",
      notePlaceholder: "Short note... (optional)",
      pickDateAria: "Select date",
      deleteDigitAria: "Delete digit",
      saveChanges: "Save Changes",
      saveExpense: "Save Expense",
      noPocket: "No Pocket",
    },
    detailDrawer: {
      title: "Transaction Details",
      srDescription: "View details, edit, or delete the selected transaction.",
      closeAria: "Close details",
    },
    reports: {
      title: "Reports",
      totalSpending: "Total Spending",
      avgPerDay: "Daily Average",
      totalTransactions: "Transactions",
      zeroSpendDays: "Zero-Spend Days",
      timesUnit: (count) => `${count} ${count === 1 ? "time" : "times"}`,
      daysUnit: (count) => `${count} ${count === 1 ? "day" : "days"}`,
      dailySpending: "Daily Spending",
      tapBarHint: "Tap a bar for details",
      dayPrefix: (day) => `Day ${day}`,
      categorySummary: "Category Summary",
      noCategoryData: "No category data for this month.",
      txCountLabel: (count) =>
        `${count} ${count === 1 ? "transaction" : "transactions"}`,
      pocketSummary: "Budget Pockets Summary",
      pocketAllocated: "Budget",
      pocketRemaining: "Pocket Left",
      pocketOver: "Over Budget",
      monthShare: "Monthly Share",
      noPocketSpending: "Unassigned Expenses",
      tapPocketToFilter: "Tap a pocket to filter",
    },
    exportPdf: {
      button: "Export PDF Report",
      previewTitle: "PDF Report Preview",
      closePreviewAria: "Close PDF preview",
      filenamePrefix: "Expense_Report",
      csvFilenamePrefix: "Expense_Report",
      docHeader: "CATATUANG • EXPENSE REPORT",
      docSubtitle: "Expense Report",
      totalLabel: "Total Spending",
      totalIncomeLabel: "Total Income",
      avgPerDay: "Daily Average",
      transactionsLabel: "Transactions",
      zeroSpendLabel: "Zero-Spend Days",
      pocketSection: "BUDGET POCKETS SUMMARY",
      colPocket: "Pocket",
      colBudget: "Budget",
      colSpent: "Spent",
      colRemaining: "Left",
      colUsed: "Used",
      filterPocketLabel: (name) => `Pocket: ${name}`,
      pocketOverviewLine: (income, allocated, unassignedLabel, unassignedAmount) =>
        `Income: ${income} • Allocated: ${allocated} • ${unassignedLabel}: ${unassignedAmount}`,
      carryOverBreakdown: (allocated, carryOver) =>
        `Allocated ${allocated} + Carry-over ${carryOver}`,
      carryOverBreakdownNeg: (allocated, carryOverAbs) =>
        `Allocated ${allocated} - Prev deficit ${carryOverAbs}`,
      categorySection: "CATEGORY SUMMARY",
      noDataThisMonth: "No data for this month yet.",
      colCategory: "Category",
      colTx: "Count",
      colShare: "Share",
      colAmount: "Amount",
      detailSection: (count) => `TRANSACTION DETAILS (${count})`,
      noTransactions: "No transactions yet.",
      colDate: "Date",
      colNote: "Note",
      moreTxNote: (count) =>
        `+ ${count} more ${count === 1 ? "transaction" : "transactions"} will appear in the PDF.`,
      preparing: "Preparing PDF...",
      shareOrSave: "Share / Save PDF",
      downloadCsv: "Download CSV",
      copySummary: "Copy Summary",
      csvHeader: "Date,Category,Note,Amount\n",
      csvHeaderWithPocket: "Date,Category,Pocket,Note,Amount\n",
      pdfReadyToast: "PDF ready to share",
      pdfSavedToast: (filename) => `${filename} downloaded`,
      pdfFailedToast: "Failed to generate PDF",
      csvDownloadedToast: (filename) => `${filename} downloaded`,
      summaryCopiedToast: "Summary copied to clipboard",
      copyFailedToast: "Could not copy summary",
      shareTitle: (monthLabel) => `Expense Report ${monthLabel}`,
      shareText: (monthLabel, total) =>
        `Expense summary for ${monthLabel}: ${total}`,
      summaryTitle: (monthLabel) => `Expense Report — ${monthLabel}`,
      summaryTotal: (total, count) =>
        `Total: ${total} (${count} ${count === 1 ? "transaction" : "transactions"})`,
      summaryAvg: (avg) => `Daily average: ${avg}`,
      summaryZero: (days) =>
        `Zero-Spend Days: ${days} ${days === 1 ? "day" : "days"}`,
      summaryPocketHeading: "Budget Pockets Summary:",
      summaryPocketLine: (name, spent, available, statusLabel, remainingAbs) =>
        `- ${name}: ${spent} / ${available} (${statusLabel} ${remainingAbs})`,
      summaryUnassignedPocketLine: (label, spent, countLabel) =>
        `- ${label}: ${spent} (${countLabel})`,
      summaryPocketBudget: (available, spent, statusLabel, remainingAbs) =>
        `Budget: ${available} | Spent: ${spent} | ${statusLabel}: ${remainingAbs}`,
      summaryCatHeading: "Category Summary:",
      footerMadeWith: "Created with CatatUang PWA",
      footerPage: (page, totalPages) => `Page ${page} / ${totalPages}`,
    },
    installCard: {
      installedTitle: "App Installed",
      installedIos: "Running from iPhone Home Screen",
      installedAndroid: "Running from Android Home Screen",
      installedOther: "Running in standalone app mode",
      standaloneBadge: "Standalone",
      promptTitle: "Install CatatUang on Device",
      promptDescPrefix: "Fast fullscreen access from your home screen with",
      promptShortcutAdd: "Add",
      promptDescMiddle: "&",
      promptShortcutReports: "Reports",
      promptOpening: "Opening prompt...",
      promptButton: "Install App",
      manualTitle: "Add to Home Screen",
      manualIosPrefix: "In Safari, tap",
      manualIosAction: "Share → Add to Home Screen",
      manualIosSuffix: "for fullscreen mode & push notifications.",
      manualAndroidPrefix: "In Chrome Android, tap menu",
      manualAndroidAction: "⋮ → Install app / Add to Home screen",
      manualAndroidSuffix: "to install CatatUang.",
      manualOther:
        "Open in Chrome/Edge (Android/Desktop) or Safari (iPhone) to install CatatUang as a fullscreen app.",
    },
    push: {
      title: "Daily Smart Reminder",
      description:
        "Only sends Web Push when you haven't logged an expense or marked Zero-Spend today.",
      toggleAria: "Toggle Smart Reminder",
      demoNote:
        "Local Demo Mode — the toggle & test button simulate the anti-spam reminder logic.",
      iosInstallWarningPrefix:
        "For Web Push on iOS 16.4+, install first via Safari →",
      iosInstallWarningAction: "Share → Add to Home Screen",
      iosConnected: "Connected on iOS Home Screen (Standalone Mode).",
      androidConnected: "Active on Android (Web Push).",
      scheduleLabel: "Reminder Schedule (WIB)",
      scheduleAria: "Reminder schedule",
      testBtn: "Test Smart Reminder Now",
      nowLabel: "Now",
      closePreviewAria: "Close notification preview",
      previewOffTitle: "Reminder Disabled",
      previewOffBody:
        "Turn on the Smart Reminder switch first to test the reminder logic.",
      previewSkippedTxTitle: (time) => `Cron ${time} WIB — Skipped`,
      previewSkippedTxBody:
        "You've already logged an expense today. Notification skipped (anti-spam).",
      previewSkippedZeroTitle: (time) => `Cron ${time} WIB — Skipped`,
      previewSkippedZeroBody:
        "Today is marked as a Zero-Spend Day. Notification muted automatically.",
      demoOnToast: "Smart Reminder (Simulation) enabled",
      demoOffToast: "Smart Reminder disabled",
      unsupportedToast: "This browser doesn't support Web Push Notifications.",
      iosNonStandaloneToast:
        "Add to Home Screen first via Safari → Share → Add to Home Screen.",
      permissionDeniedToast:
        "Notification permission was denied in device settings.",
      missingVapidToast: "NEXT_PUBLIC_VAPID_PUBLIC_KEY is not configured.",
      noPushManagerToast: "This device doesn't support PushManager.",
      saveFailedToast: "Failed to save notification subscription.",
      enabledToast: "Daily Smart Reminder enabled",
      enableErrorToast: "Failed to enable push notifications.",
      disabledToast: "Smart Reminder disabled",
      disableErrorToast: "Failed to disable push notifications.",
    },
    settings: {
      title: "Settings",
      manageCategories: "Manage Categories",
      addCategory: "Add",
      editCategoryAria: (name) => `Edit category ${name}`,
      appearanceAndAccount: "Appearance & Account",
      darkMode: "Dark Mode",
      darkModeAria: "Toggle Dark Mode",
      language: "Language",
      languageChangedToast: "Language switched to English",
      connectedAccount: "Connected Account",
      supabaseUserFallback: "Supabase User",
      cloudBadge: "Cloud",
      signOut: "Sign Out",
      currentStorage: "Current Storage",
      localDemoStorage: "Local Storage (Demo)",
      offlineBadge: "Offline",
      supabaseLoginPage: "Supabase Login Page",
      open: "Open",
      resetDemo: "Reset Demo Data",
      restoreInitial: "Restore defaults",
      pwaGuideTitle: "PWA & Notifications Guide",
      pwaGuideAndroidPrefix: "Android (Chrome):",
      pwaGuideAndroidBody1: "tap the",
      pwaGuideAndroidBtn: "Install App",
      pwaGuideAndroidBody2: "button above or open",
      pwaGuideAndroidMenu: "⋮ → Install app",
      pwaGuideAndroidBody3: ". Long-press the app icon for quick shortcuts",
      pwaGuideIosPrefix: "iPhone (Safari iOS 16.4+):",
      pwaGuideIosBody1: "tap",
      pwaGuideIosAction: "Share → Add to Home Screen",
      pwaGuideIosBody2: ", then open from your Home Screen icon (",
      pwaGuideTogglePrefix: "Enable the",
      pwaGuideToggleName: "Daily Smart Reminder",
      pwaGuideToggleSuffix: "toggle above to trigger notification permission.",
      catDrawerEditTitle: "Edit Category",
      catDrawerAddTitle: "Add Category",
      catDrawerDesc: "Choose a name, icon, and accent color.",
      closeCatDrawerAria: "Close category form",
      catNameLabel: "Category Name",
      catNamePlaceholder: "e.g., Health, Entertainment...",
      catIconLabel: "Icon",
      pickIconAria: (iconKey) => `Select icon ${iconKey}`,
      catColorLabel: "Color",
      pickColorAria: (hex) => `Select color ${hex}`,
      saveCategory: "Save Category",
      deleteCategory: "Delete Category",
    },
    login: {
      subtitle: "Minimalist daily expense tracker inspired by Dime",
      supabaseMissingTitle: "Supabase Not Configured",
      supabaseMissingDescBefore: "Set",
      supabaseMissingDescMid: "and",
      supabaseMissingDescAfter:
        "to enable cloud sync & authentication.",
      continueDemo: "Continue in Local Demo Mode",
      signInTab: "Sign In",
      signUpTab: "Sign Up",
      emailLabel: "Email",
      emailPlaceholder: "you@email.com",
      passwordLabel: "Password",
      passwordPlaceholder: "At least 6 characters",
      processing: "Processing...",
      signInBtn: "Sign In",
      signUpBtn: "Create Account",
      footerNote:
        "Personal expense data is protected by Supabase Auth & Row Level Security.",
      signInFailed: "Sign in failed",
      signInSuccess: "Signed in successfully",
      signUpFailed: "Sign up failed",
      checkEmailSuccess: "Check your email to verify your account.",
      accountCreatedSuccess: "Account created successfully",
    },
    toasts: {
      appInstalled: "CatatUang installed successfully!",
      amountRequired: "Please enter an amount greater than Rp 0",
      txSaved: (amount) => `Saved • ${amount}`,
      txSaveFailed: "Failed to save transaction",
      txUpdated: "Changes saved",
      txUpdateFailed: "Failed to update transaction",
      txDeleted: "Transaction deleted",
      txDeleteFailed: "Failed to delete transaction",
      zeroSpendMarked: "Marked Zero-Spend • Reminder skipped",
      zeroSpendMarkFailed: "Failed to mark Zero-Spend day",
      zeroSpendUnmarked: "Zero-Spend status removed",
      zeroSpendUnmarkFailed: "Failed to remove Zero-Spend status",
      catNameRequired: "Category name is required",
      catCreated: (name) => `Category "${name}" added`,
      catCreateFailed: "Failed to create category",
      catUpdated: "Category updated",
      catUpdateFailed: "Failed to update category",
      catDeactivated: "Category archived (still used by transactions)",
      catDeleted: "Category deleted",
      catDeleteFailed: "Failed to delete category",
      demoReset: "Demo data restored",
      pocketNameRequired: "Pocket name is required",
      pocketCreated: (name) => `Pocket "${name}" created`,
      pocketCreateFailed: "Failed to create pocket",
      pocketUpdated: "Pocket updated",
      pocketUpdateFailed: "Failed to update pocket",
      pocketArchived: "Pocket archived (still has history)",
      pocketDeleted: "Pocket deleted",
      pocketDeleteFailed: "Failed to delete pocket",
      allocationSaved: "Pocket allocation saved",
      allocationSaveFailed: "Failed to save allocation",
      allocationsCopied: (count) => `Copied ${count} pocket allocations from last month`,
      allocationsCopyEmpty: "No allocations found in previous month",
      allocationsCopyFailed: "Failed to copy previous month allocations",
      incomeAmountRequired: "Enter an income amount greater than Rp 0",
      incomeSourceRequired: "Income source is required",
      incomeSaved: (amount) => `Income saved • ${amount}`,
      incomeSaveFailed: "Failed to save income",
      incomeUpdated: "Income updated",
      incomeUpdateFailed: "Failed to update income",
      incomeDeleted: "Income deleted",
      incomeDeleteFailed: "Failed to delete income",
    },
    pockets: {
      title: "Budget Pockets",
      unassignedLabel: "Ready to Assign",
      overAllocatedLabel: "Over-Allocated",
      totalIncomeLabel: "Total Income",
      allocatedLabel: "Allocated",
      addIncomeBtn: "Income",
      copyPrevMonthBtn: "Copy Last Month",
      sectionTitle: "Your Pockets",
      addPocketBtn: "Add Pocket",
      emptyTitle: "No budget pockets yet",
      emptyDesc:
        "Create pockets like Daily, Household, or Savings to split your monthly income.",
      rolloverBadge: "Rollover",
      resetBadge: "Reset",
      archivedBadge: "Archived",
      remainingLabel: "Left",
      overBudgetLabel: "Over",
      spentOfLabel: (spent, available) => `${spent} of ${available}`,
      carryOverLabel: (amount) => `Carry-over: ${amount}`,
      setAllocationBtn: "Allocate",
      noPocketCardTitle: "Unassigned Expenses",
      noPocketCardDesc: (count) =>
        `${count} ${count === 1 ? "transaction" : "transactions"} without a pocket`,
      incomeDrawerTitle: "Manage Income",
      incomeDrawerDesc:
        "Record your income for this month to split across your budget pockets.",
      incomeAmountLabel: "Income Amount",
      incomeSourceLabel: "Source",
      incomeSourcePlaceholder: "e.g., Salary, Bonus, Freelance...",
      incomeNotePlaceholder: "Note... (optional)",
      incomeSaveBtn: "Save Income",
      incomeUpdateBtn: "Save Changes",
      incomeListTitle: "This Month's Income",
      incomeEmpty: "No income recorded for this month yet.",
      incomeNewBtn: "Add New",
      pocketAddTitle: "Add Budget Pocket",
      pocketEditTitle: "Edit Budget Pocket",
      pocketDrawerDesc: "Set a name, icon, color, and monthly balance rule.",
      pocketNameLabel: "Pocket Name",
      pocketNamePlaceholder: "e.g., Daily, Household, Kids...",
      pocketIconLabel: "Icon",
      pocketColorLabel: "Color",
      rolloverLabel: "Roll over unused balance",
      rolloverDesc:
        "OFF = reset every month (default). ON = unused balance carries over to next month.",
      pocketSaveBtn: "Save Pocket",
      pocketDeleteBtn: "Delete Pocket",
      allocDrawerTitle: "Set Allocation",
      allocDrawerDesc: (monthLabel) => `Budget split for ${monthLabel}`,
      allocRemainingHint: (amount) => `Ready to assign: ${amount}`,
      fillRemainingBtn: "Fill Left",
      clearZeroBtn: "Rp 0",
      allocSaveBtn: "Save Allocation",
      detailEditPocket: "Edit",
      detailSetAlloc: "Allocate",
      detailAllocated: "Allocated",
      detailCarryOver: "Carry-Over",
      detailSpent: "Spent",
      detailRemaining: "Remaining",
      detailTxTitle: "Transactions in This Pocket",
      detailEmptyTx: "No expenses recorded in this pocket this month.",
      detailAddTxBtn: "Add Expense Here",
    },
  },
};
