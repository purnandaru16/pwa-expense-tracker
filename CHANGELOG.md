# Changelog

Semua perubahan penting pada proyek **CatatUang PWA** dicatat dalam file ini.

Format mengacu pada [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan penomoran versi menggunakan [Semantic Versioning (SemVer)](https://semver.org/lang/id/):
- **PATCH** (`v1.0.x`) — perbaikan bug & penyesuaian kecil
- **MINOR** (`v1.x.0`) — fitur baru yang tetap kompatibel ke belakang
- **MAJOR** (`vx.0.0`) — perubahan arsitektur besar atau *breaking changes*

---

## [Unreleased]

### Planned / Next
- Perubahan dan peningkatan berikutnya akan dicatat di sini sebelum dirilis sebagai versi berikutnya.

---

## [1.3.1] - 2026-12-20

### Fixed
- Memperbaiki regresi kantong nonaktif yang ikut muncul kembali di halaman **Kantong** (`/pockets`): `buildMonthlyPocketOverview` kembali hanya menampilkan kantong aktif (`is_active = true`) secara default, sehingga alokasi kantong yang dinonaktifkan kembali ke *Belum Dialokasikan*.
- Membatasi tampilan kantong nonaktif di **Laporan** (`/reports`), **PDF**, dan **Salin Ringkasan** hanya jika kantong tersebut benar-benar memiliki transaksi pada bulan yang dipilih, lengkap dengan label **`Nonaktif` / `Archived`**.
- Memperbaiki logika `deletePocket` (mode Supabase & Demo) agar kantong tanpa riwayat transaksi langsung dihapus permanen beserta alokasinya (tidak lagi diarsipkan hanya karena pernah memiliki alokasi).

---

## [1.3.0] - 2026-12-20

### Added
- **Info & Filter Kantong Budget di Laporan (`/reports`), PDF, CSV & Ringkasan Teks:**
  - Filter pil **Kantong** (`Semua`, masing-masing kantong aktif/bersejarah pada bulan tersebut, dan `Tanpa Kantong`) di halaman Laporan beserta kartu KPI 2×2 dan kartu progres **Kantong** terfokus yang adaptif (menampilkan rincian alokasi & carry-over/defisit untuk kantong Rollover).
  - Kartu **Ringkasan Kantong** di halaman Laporan dengan ringkasan arus kas (`Total Pemasukan`, `Dialokasikan`, `Belum Dialokasikan` / `Melebihi Pemasukan`), progress bar tiap kantong yang dapat diketuk untuk memfilter laporan, serta baris `Pengeluaran Tanpa Kantong`.
  - Pembaruan generator **PDF** (`src/lib/pdf.ts`) & pratinjau mini A4 (`src/components/ExportPdfBtn.tsx`): nama file otomatis menyertakan slug kantong saat difilter, KPI adaptif (4 kolom saat menampilkan Kantong), tabel **Ringkasan Kantong** dengan proteksi paginasi dan highlight merah untuk over-budget, serta kolom **Kantong** pada tabel rincian transaksi (mode `Semua`).
  - Dukungan kolom **`Kantong`** pada ekspor **CSV** (saat memiliki data kantong) serta blok **Ringkasan Kantong** pada fitur **Salin Ringkasan**; kantong terarsip yang masih memiliki riwayat/alokasi pada bulan terkait tetap terlihat di laporan.
  - Dukungan penuh dwibahasa (`ID` dengan istilah `Kantong` & `EN` dengan istilah `Pocket`).

---

## [1.2.1] - 2026-12-20

### Changed
- Mengubah istilah bahasa Indonesia **`Pos`** menjadi **`Kantong`** di seluruh antarmuka (`Kantong Budget`, `Daftar Kantong`, `Tanpa Kantong`, navigasi bawah, toast, pesan validasi server, dan data demo).
- Menambahkan ikon **`baby`** untuk alokasi **Kantong Anak** pada pilihan ikon kantong (`POCKET_ICON_OPTIONS`), menggantikan ikon `tag` (tetap *backwards compatible* bila ada kantong lama yang memakai `tag`).

### Fixed
- Memperbaiki jarak label (`block`) dan padding palet warna pada form Kantong (`PocketFormDrawer`), form Kategori (`SettingsView`), dan form Login (`LoginView`) agar label **Warna** tidak bertumpuk dengan ring pilihan warna.
- Menutup bottom sheet **Kelola Pemasukan** (`IncomeDrawer`) secara otomatis setelah pemasukan berhasil disimpan atau diperbarui.

---

## [1.2.0] - 2026-12-20

### Added
- **Pos Budget (Budget Pockets) & Pecah Pemasukan (Opsi A — terpisah dari Kategori):**
  - Halaman baru **`Pos` / `Pockets`** (`/pockets`) pada navigasi bawah 4 tab (`Transaksi | Pos | Laporan | Pengaturan`) untuk mencatat pemasukan bulanan, memantau saldo **Belum Dialokasikan**, dan memecah anggaran ke masing-masing pos.
  - **Reset vs Rollover per Pos:** default tiap pos adalah **Reset bulanan**, namun user dapat mengaktifkan toggle **Bawa sisa ke bulan depan** (*Rollover*) secara individual pada setiap pos.
  - Tombol **Salin Bulan Lalu** untuk menduplikasi alokasi bulan sebelumnya dengan cepat.
  - **Pocket Detail Drawer** menampilkan riwayat transaksi khusus pos tersebut beserta tombol **Catat di Pos Ini** (otomatis *pre-select* pos di `QuickAddDrawer`).
  - Integrasi opsional `pocket_id` di `QuickAddDrawer`, filter cepat per pos di Dashboard (`/`), dan label pos pada detail transaksi (transaksi lama tanpa pos tetap aman sebagai *Tanpa Pos*).
  - Migrasi SQL non-breaking `supabase/migrations/0003_budget_pockets.sql` (`budget_pockets`, `incomes`, `pocket_allocations`, kolom nullable `transactions.pocket_id` + RLS) beserta fallback aman bila migrasi belum dijalankan, Mode Demo Lokal, dan dukungan penuh `ID` & `EN`.

---

## [1.1.0] - 2026-12-20

### Added
- **Dukungan Bahasa Indonesia (`ID`) & English (`EN`):**
  - Switcher bahasa **`ID | EN`** di halaman Pengaturan (`/settings`) dan layar Login (`/login`) dengan pergantian instan tanpa reload serta penyimpanan lokal + cookie (`catatuang_locale`).
  - Terjemahan otomatis 6 kategori default sistem (*Makan & Minum* ↔ *Food & Drink*, *Kopi & Jajan* ↔ *Coffee & Snacks*, *Transportasi* ↔ *Transport*, *Belanja Harian* ↔ *Groceries*, *Tagihan & Rutin* ↔ *Bills & Utilities*, *Lainnya* ↔ *Others*); kategori kustom buatan pengguna tetap memakai nama aslinya.
  - Lokalisasi format tanggal (`Hari Ini`/`Today`, nama hari & bulan), label seluruh UI/toast, laporan **PDF**, **CSV**, dan **Salin Ringkasan** (mata uang tetap **`Rp`**).
  - Sinkronisasi bahasa per perangkat untuk **notifikasi Cron Web Push harian** lewat migrasi SQL `supabase/migrations/0002_push_subscription_locale.sql` (dengan fallback aman bila migrasi belum dijalankan).

---

## [1.0.0] - 2026-12-20

Rilis pertama **CatatUang** — Personal Expense Tracker PWA minimalis ala *Dime* untuk **iOS, Android & Web**.

### Added
- **Inti & UI/UX ala Dime:**
  - Dashboard bulanan (`/`) dengan navigasi bulan, hero total pengeluaran (`tabular-nums`), dan pengelompokan transaksi per tanggal beserta subtotal harian.
  - **Stacked Category Bar** interaktif dengan tooltip dan filter kategori.
  - **Quick Add & Edit Drawer** berbasis `Vaul` dengan custom numpad (`0–9`, `000`, `⌫`), dukungan keyboard desktop, pilihan kategori horizontal scrollable, catatan (`text-base` anti auto-zoom Safari), dan date picker pill.
  - **Detail Transaksi Drawer** dengan aksi Edit dan Hapus.
  - Fitur **Zero-Spend Day** kontekstual (muncul saat hari ini belum ada catatan) untuk membisukan reminder harian.
  - Dukungan **Mode Terang & Mode Gelap** monokrom Zinc (`next-themes` + Tailwind CSS v4).
- **Database, Auth & Dual-Mode:**
  - Migrasi SQL Supabase (`supabase/migrations/0001_init.sql`) untuk 4 tabel (`categories`, `transactions`, `daily_logs`, `push_subscriptions`), trigger `updated_at`, kebijakan **Row Level Security (RLS)**, dan *seed* 6 kategori default.
  - Autentikasi email/password (`/login`) menggunakan `@supabase/ssr` & proteksi rute via `src/middleware.ts`.
  - Server Actions untuk CRUD transaksi, *zero-spend*, dan pengelolaan kategori kustom (tambah/edit/hapus/nonaktifkan).
  - Fallback otomatis **Mode Demo Lokal** berbasis `localStorage` saat variabel environment Supabase belum dikonfigurasi.
- **Laporan & Export:**
  - Halaman Laporan (`/reports`) dengan 4 kartu KPI, grafik batang pengeluaran harian interaktif, dan ringkasan kategori berprogress bar.
  - Export laporan PDF client-side (`jsPDF` + `jspdf-autotable`) dengan pratinjau A4 dan **Web Share API** (iOS/Android Share Sheet, fallback `doc.save()`).
  - Ekspor **CSV** (UTF-8) dan **Salin Ringkasan Teks**.
- **Smart Reminder & PWA Lintas Platform (iOS & Android):**
  - Notifikasi harian via **Web Push (`web-push` VAPID)** + **Vercel Cron** (`30 13 * * *` / `20:30 WIB`) di `/api/cron/reminder`, lengkap dengan logika anti-bising dan auto-hapus subscription `410`/`404`.
  - Service Worker (`public/sw.js`) & manifest (`public/manifest.json`) dengan `display: "standalone"`, `id: "/"`, ikon `any` & `maskable`, dan **App Shortcuts** Android (**Catat** → `/?quickAdd=1`, **Laporan** → `/reports`).
  - Ikon `badge-72.png` monokrom transparan untuk status bar Android.
  - `PwaProvider` & `InstallPwaCard` untuk registrasi SW otomatis, prompt install 1-ketuk Android (`beforeinstallprompt`), deteksi mode `standalone`, dan panduan instalasi adaptif iOS/Android.
  - Penanganan notifikasi uji lintas platform via `registration.showNotification(...)`.
  - Label versi aplikasi di halaman Pengaturan yang otomatis mengikuti `package.json`.

### Fixed
- Penanganan keyboard virtual iOS PWA pada seluruh bottom drawer (`Drawer`, `QuickAddDrawer`, drawer kategori di `SettingsView`, dan pratinjau PDF di `ExportPdfBtn`): menonaktifkan `repositionInputs` bawaan Vaul, menambahkan hook `visualViewport` (`resize`/`scroll` + `offsetTop`), menyembunyikan `::after` saat keyboard aktif, struktur header/footer tetap dengan body scrollable, serta menyembunyikan numpad sementara saat mengetik catatan di perangkat sentuh.
