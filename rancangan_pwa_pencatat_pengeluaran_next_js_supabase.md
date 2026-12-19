# Rancangan Aplikasi: Personal Expense Tracker (PWA)
**Stack:** Next.js (App Router) + Supabase + Tailwind CSS + shadcn/ui + Vercel

Dokumen ini berisi spesifikasi produk, arsitektur teknis, skema database (dengan Supabase Auth & RLS), struktur folder, spesifikasi UI/UX minimalis ala *Dime*, dan panduan implementasi untuk aplikasi pencatat pengeluaran pribadi berbasis **PWA** yang dioptimalkan untuk **iOS**.

---

## 1. Ringkasan & Tujuan Proyek
* **Tujuan:** Menyediakan aplikasi pencatat pengeluaran harian yang super cepat diakses dari iPhone tanpa perlu rilis ke App Store.
* **Target Platform:** Mobile-first web app (Safari iOS dalam mode *Add to Home Screen* / *Standalone*).
* **Fitur Inti (MVP):**
  1. Input pengeluaran cepat (maksimal 3 ketukan dengan *custom numpad*).
  2. Penanda *Zero-Spend Day* (hari tanpa pengeluaran).
  3. *Smart Reminder* harian via Web Push Notification (iOS 16.4+).
  4. Export laporan bulanan ke format PDF sederhana (mendukung *iOS Share Sheet*).
  5. Keamanan data menggunakan Supabase Auth + Row Level Security (RLS).

---

## 2. Tech Stack Terkunci
* **Framework:** Next.js (App Router, TypeScript)
* **Styling & UI:** Tailwind CSS + **shadcn/ui** + **Vaul** (Drawer) + **Lucide React** (ikon) + **Sonner** (toast)
* **Database & Auth:** Supabase (PostgreSQL + Supabase Auth + `@supabase/ssr`)
* **Push Notification:** Library `web-push` (Node.js) di Next.js Route Handlers + **Vercel Cron Jobs**
* **PDF Generator:** `jsPDF` + `jspdf-autotable` (client-side rendering)
* **Hosting:** Vercel (otomatis HTTPS, syarat mutlak PWA & Web Push iOS)

---

## 3. Skema Database (Supabase PostgreSQL)

Nominal transaksi menggunakan `BIGINT` (satuan Rupiah penuh) untuk menghindari galat pembulatan. Setiap tabel menyertakan `user_id` agar terlindungi oleh **Row Level Security (RLS)** bawaan Supabase.

```sql
-- 1. Master kategori pengeluaran
CREATE TABLE categories (
    id          SERIAL PRIMARY KEY,
    user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL jika kategori default sistem
    name        VARCHAR(50) NOT NULL,
    icon        VARCHAR(30) NOT NULL,   -- Contoh: 'utensils', 'coffee', 'car'
    color       VARCHAR(7)  NOT NULL,   -- Hex color, contoh: '#FF6B6B'
    is_active   BOOLEAN     DEFAULT TRUE
);

-- 2. Catatan transaksi harian
CREATE TABLE transactions (
    id               BIGSERIAL PRIMARY KEY,
    user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id      INT NOT NULL REFERENCES categories(id),
    amount           BIGINT NOT NULL CHECK (amount > 0),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    note             VARCHAR(255),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_date ON transactions (user_id, transaction_date DESC);

-- 3. Penanda "Hari ini tidak ada pengeluaran" (Anti-spam reminder)
CREATE TABLE daily_logs (
    user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    log_date      DATE NOT NULL,
    is_zero_spend BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, log_date)
);

-- 4. Token Web Push perangkat (iPhone / browser)
CREATE TABLE push_subscriptions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint   TEXT NOT NULL UNIQUE,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    user_agent VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Kebijakan Keamanan (RLS)
* Aktifkan RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`) pada keempat tabel.
* Terapkan policy `auth.uid() = user_id` untuk `SELECT`, `INSERT`, `UPDATE`, `DELETE` pada `transactions`, `daily_logs`, dan `push_subscriptions`.
* Untuk `categories`, izinkan `SELECT` jika `user_id IS NULL OR auth.uid() = user_id`.

---

## 4. Arsitektur Data & Route Handlers (Next.js)

Dengan Next.js App Router + Supabase, operasi CRUD standar cukup menggunakan **Server Actions** atau **Supabase Client**, sementara endpoint API khusus hanya dibuat untuk kebutuhan Web Push dan Cron Job.

### A. Server Actions (CRUD Utama)
* `addTransaction(formData)`: Insert ke `transactions` & otomatis hapus baris `daily_logs` di tanggal yang sama jika ada.
* `updateTransaction(id, formData)` & `deleteTransaction(id)`: Edit/hapus transaksi.
* `markZeroSpend(date)`: Upsert `is_zero_spend = TRUE` ke `daily_logs`.
* `getMonthlyReport(month)`: Query agregasi total, ringkasan per kategori, dan daftar transaksi untuk bulan `YYYY-MM`.

### B. Route Handlers (`app/api/...`)
| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/push/subscribe` | Simpan `PushSubscription` dari iPhone ke tabel `push_subscriptions` |
| `DELETE` | `/api/push/subscribe` | Hapus subscription saat user menonaktifkan reminder |
| `GET` | `/api/cron/reminder` | Dipanggil oleh **Vercel Cron** setiap hari (misal 13:30 UTC / 20:30 WIB). Dilindungi header `Authorization: Bearer <CRON_SECRET>` dan menggunakan `SUPABASE_SERVICE_ROLE_KEY` untuk mengecek user yang belum mencatat hari itu lalu mengirim Web Push via `web-push`. |

---

## 5. Struktur Folder Proyek (Next.js App Router)

```text
├── public/
│   ├── icons/                 # Ikon PWA (192x192, 512x512, apple-touch-icon)
│   ├── manifest.json          # Konfigurasi PWA (display: "standalone")
│   └── sw.js                  # Service Worker (handle push & notificationclick)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── cron/reminder/route.ts
│   │   │   └── push/subscribe/route.ts
│   │   ├── login/page.tsx     # Halaman login Supabase Auth
│   │   ├── reports/page.tsx   # Ringkasan bulanan & tombol Export PDF
│   │   ├── settings/page.tsx  # Toggle Web Push iOS & kelola kategori
│   │   ├── layout.tsx         # Root layout + meta tag Apple PWA
│   │   └── page.tsx           # Dashboard utama + tombol Zero-Spend + FAB
│   ├── components/
│   │   ├── ui/                # Komponen shadcn/ui (drawer, button, card, dll.)
│   │   ├── QuickAddDrawer.tsx # Bottom sheet input cepat (Vaul + custom numpad)
│   │   ├── CategoryBar.tsx    # Stacked bar horizontal proporsi kategori
│   │   ├── BottomNav.tsx      # Navigasi bawah 3 tab + tombol '+' pil tengah
│   │   ├── PushToggle.tsx     # Tombol eksplisit izin notifikasi iOS
│   │   └── ExportPdfBtn.tsx   # Generator jsPDF + Web Share API
│   └── lib/
│       ├── supabase/
│       │   ├── client.ts      # Browser client
│       │   ├── server.ts      # Server component / Action client
│       │   └── admin.ts       # Service role client (khusus Cron)
│       └── pdf.ts             # Logika layout tabel jsPDF
├── vercel.json                # Konfigurasi jadwal Vercel Cron
└── .env.local                 # Environment variables
```

---

## 6. Environment Variables (`.env.local`)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...     # Hanya untuk server/cron, jangan expose ke client

# Web Push (VAPID) - generate via `npx web-push generate-vapid-keys`
NEXT_PUBLIC_VAPID_PUBLIC_KEY=BEl62...
VAPID_PRIVATE_KEY=xxxx...
VAPID_SUBJECT=mailto:emailkamu@domain.com

# Vercel Cron Security
CRON_SECRET=random_string_rahasia
```

---

## 7. Spesifikasi Khusus iOS (PWA, Push & PDF)

1. **Web Push iOS (16.4+):**
   * `public/manifest.json` wajib mencantumkan `"display": "standalone"`.
   * Pengguna wajib menginstal via *Safari -> Share -> Add to Home Screen*.
   * Tombol di `PushToggle.tsx` harus memanggil `Notification.requestPermission()` secara langsung di dalam event `onClick`.
   * Jika `web-push` menerima error status `410` atau `404` saat cron berjalan, otomatis hapus baris subscription terkait di Supabase.
2. **Export PDF Nyaman di iPhone:**
   * Menggunakan `jsPDF` + `jspdf-autotable` untuk membuat laporan 1–2 halaman (Header & Total, Tabel Ringkasan Kategori, Tabel Rincian Transaksi).
   * Di iOS PWA, konversi output PDF menjadi `File` object lalu panggil `navigator.share({ files: [pdfFile] })` agar muncul *iOS Share Sheet* (*Save to Files*, WhatsApp, dll.). Gunakan `doc.save()` sebagai *fallback* di desktop.

---

## 8. Spesifikasi UI/UX (Gaya Minimalis ala Dime)

Desain mengadopsi pendekatan **monokrom minimalis** ala aplikasi iOS *Dime*: minim distraksi, hierarki angka yang tegas, penggunaan ruang kosong yang lega, dan seluruh aksi utama berada dalam jangkauan ibu jari di bagian bawah layar.

### A. Prinsip Desain & Aturan Native-Feel iOS
* **Tipografi:** Gunakan font sistem iOS (`-apple-system, BlinkMacSystemFont, "SF Pro Display"`) atau `Inter`. Wajib pasang class `tabular-nums` pada seluruh angka nominal agar rata kanan dengan presisi.
* **Anti Zoom-In Safari:** Semua `<input>` teks (seperti catatan transaksi) wajib berukuran minimal `16px` (`text-base`).
* **Safe Area iPhone:** Terapkan `pt-[env(safe-area-inset-top)]` pada header dan `pb-[env(safe-area-inset-bottom)]` pada navigasi bawah serta *drawer* agar tidak tertutup *Dynamic Island* atau *Home Indicator*.
* **Respons Sentuhan:** Pasang `touch-action: manipulation` pada tombol/numpad (hilangkan delay *double-tap*) dan `overscroll-behavior-y: none` pada `body`.

### B. Palet Warna (Zinc Monochrome + Aksen Kategori)
Gunakan skala warna `Zinc` dari Tailwind CSS untuk permukaan monokrom, lalu biarkan warna hanya muncul pada ikon kategori dan *stacked bar*.

| Peran | Light Mode | Dark Mode | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Background Utama** | `#FAFAFA` (`zinc-50`) | `#09090B` (`zinc-950`) | Latar kanvas utama layar |
| **Surface / Card** | `#FFFFFF` (`white`) | `#18181B` (`zinc-900`) | Kartu transaksi, action card, bottom sheet |
| **Border Halus** | `#E4E4E7` (`zinc-200`) | `#27272A` (`zinc-800`) | Garis pemisah tipis (`1px`) antar item |
| **Teks Primer** | `#09090B` (`zinc-950`) | `#FAFAFA` (`zinc-50`) | Nominal utama, judul halaman |
| **Teks Sekunder** | `#71717A` (`zinc-500`) | `#A1A1AA` (`zinc-400`) | Tanggal, catatan, label persentase |
| **Aksen Primer (CTA)** | `#09090B` (`zinc-950`) | `#FAFAFA` (`zinc-50`) | Tombol `+` pil bawah, tombol Simpan |
| **Aksen Zero-Spend** | `#10B981` (`emerald-500`) | `#34D399` (`emerald-400`) | Badge status "Hari ini tidak jajan" |

**Palet Kategori Default (6 kategori awal):**
* Makan & Minum: `#F97316` (Orange)
* Kopi & Jajan: `#8B5CF6` (Violet)
* Transportasi: `#3B82F6` (Blue)
* Belanja Harian: `#EC4899` (Pink)
* Tagihan & Rutin: `#14B8A6` (Teal)
* Lainnya: `#71717A` (Zinc)

### C. Wireframe 3 Layar Utama

#### 1. Layar Dashboard / Transaksi (`/`)
```text
+---------------------------------------+
|           <  Desember 2026  >         |  <- Selector bulan
|                                       |
|        TOTAL PENGELUARAN              |
|          Rp 1.450.000                 |  <- Font besar, bold, tabular-nums
|                                       |
|  [==========|======|====|===]         |  <- Stacked bar kategori (tinggi 8px)
|                                       |
|  +---------------------------------+  |  <- Action Card kontekstual (hanya
|  | Belum ada catatan hari ini      |  |     muncul jika hari ini kosong)
|  | [ Tandai Tidak Jajan (Rp 0) ]   |  |
|  +---------------------------------+  |
|                                       |
|  HARI INI, 18 DES            Rp 75.000|  <- Group header + subtotal harian
|  +---------------------------------+  |
|  | (☕) Kopi Susu          Rp 25.000|  |  <- Ikon bulat + catatan + nominal
|  | (🍜) Makan Siang        Rp 50.000|  |
|  +---------------------------------+  |
|                                       |
|  KEMARIN, 17 DES            Rp 120.000|
|  +---------------------------------+  |
|  | (🚗) Bensin            Rp 120.000|  |
|  +---------------------------------+  |
|                                       |
|  [ 🏠 ]       (   +   )       [ 📊 ]  |  <- Bottom Nav + tombol '+' pil gelap
+---------------------------------------+
```

#### 2. Quick Add Drawer (Bottom Sheet via `Vaul`)
```text
+---------------------------------------+
|                ======                 |  <- Drag handle (geser ke bawah tutup)
|                                       |
|               Rp 25.000               |  <- Display nominal besar & center
|                                       |
|  [☕ Kopi] [🍜 Makan] [🚗 Trans] ...  |  <- Horizontal scroll pill kategori
|                                       |
|  [ Catatan singkat... ]  [ 18 Des ]   |  <- Input text-base (16px) + date pill
|                                       |
|  +----------+----------+----------+   |
|  |    1     |    2     |    3     |   |
|  +----------+----------+----------+   |
|  |    4     |    5     |    6     |   |  <- Custom Numpad (hindari keyboard
|  +----------+----------+----------+   |     bawaan iOS agar layar tidak loncat)
|  |    7     |    8     |    9     |   |
|  +----------+----------+----------+   |
|  |   000    |    0     |    ⌫     |   |
|  +----------+----------+----------+   |
|                                       |
|  [         Simpan Transaksi        ]  |  <- Tombol full-width kontras tinggi
+---------------------------------------+
```

#### 3. Layar Laporan & Export PDF (`/reports`)
```text
+---------------------------------------+
|  Laporan            < Des 2026 >      |
|                                       |
|  +----------------+----------------+  |
|  | Total Bulan    | Rata-rata/Hari |  |  <- 2 KPI Card ringkas
|  | Rp 1.450.000   | Rp 80.500      |  |
|  +----------------+----------------+  |
|                                       |
|  RINGKASAN KATEGORI                   |
|  [==========|======|====|===]         |  <- Stacked bar proporsi
|                                       |
|  (🍜) Makan & Minum   45%   Rp 652.500|  <- Diurutkan dari terbesar
|  (🚗) Transportasi    25%   Rp 362.500|
|  (☕) Kopi & Jajan    18%   Rp 261.000|
|  (🛒) Belanja Harian  12%   Rp 174.000|
|                                       |
|  +---------------------------------+  |
|  |    📄 Export Laporan PDF        |  |  <- Trigger jsPDF + iOS Share Sheet
|  +---------------------------------+  |
|                                       |
|  [ 🏠 ]       (   +   )       [ 📊 ]  |
+---------------------------------------+
```

### D. Daftar Komponen `shadcn/ui` + `Vaul`
Cukup instal komponen minimal berikut agar bundle tetap ringan:

```bash
npx shadcn@latest init
npx shadcn@latest add drawer button card input switch sonner separator badge
```

| Komponen | Library Dasar | Penggunaan di Aplikasi |
| :--- | :--- | :--- |
| `Drawer` | `vaul` | *Bottom sheet* `QuickAddDrawer` untuk input & edit transaksi dengan animasi *drag-to-dismiss* khas iOS. |
| `Button` | `@radix-ui/react-slot` | Tombol `+` pil, tombol *Zero-Spend*, tombol Export PDF, dan tombol keypad numpad. |
| `Card` | Tailwind | Wadah daftar transaksi per tanggal, kartu KPI laporan, dan *action card* pengingat harian. |
| `Input` | HTML Input | Kolom catatan transaksi (wajib `text-base`) dan form login. |
| `Switch` | `@radix-ui/react-switch` | Toggle pengingat harian Web Push di halaman `/settings`. |
| `Sonner` | `sonner` | Notifikasi toast ringan (*"Tersimpan"*, *"Ditandai tidak jajan"*, *"PDF siap dibagikan"*). |
| `Badge` | Tailwind | Penanda persentase kategori dan status *Zero-Spend Day*. |
| `Separator` | `@radix-ui/react-separator` | Garis pemisah tipis antar baris transaksi di dalam kartu. |

---

## 9. Roadmap Implementasi (Checklist)

### Fase 1: Setup Proyek & Supabase
- [ ] Inisialisasi Next.js (`npx create-next-app@latest`) + Tailwind CSS + `shadcn/ui` + `@supabase/ssr`.
- [ ] Buat proyek Supabase, jalankan SQL migrasi 4 tabel + RLS + *seed* 6 kategori awal.
- [ ] Setup halaman `/login` dan middleware Next.js untuk proteksi rute.

### Fase 2: Core CRUD & UI Mobile-First (Ala Dime)
- [ ] Bangun `BottomNav`, `CategoryBar`, dan Dashboard (`/`) dengan *action card* *Zero-Spend Day*.
- [ ] Bangun `QuickAddDrawer` menggunakan `shadcn/ui` `Drawer` (`Vaul`) + *custom numpad* (`0–9`, `000`, `⌫`).
- [ ] Implementasi Server Actions untuk tambah/edit/hapus transaksi dan *zero-spend*.
- [ ] Tambahkan `manifest.json`, ikon Apple, dan meta tag PWA + *safe-area* di `layout.tsx`.

### Fase 3: Smart Reminder (Web Push + Vercel Cron)
- [ ] Generate VAPID keys dan buat `public/sw.js` untuk menangkap event `push` dan `notificationclick`.
- [ ] Implementasi `PushToggle.tsx` di `/settings` dan endpoint `/api/push/subscribe`.
- [ ] Buat `/api/cron/reminder` dan atur jadwal harian di `vercel.json`.

### Fase 4: Export PDF & Deploy
- [ ] Bangun halaman `/reports` dengan filter bulan, KPI ringkas, dan breakdown kategori.
- [ ] Implementasi `lib/pdf.ts` (`jsPDF` + `jspdf-autotable`) dan `ExportPdfBtn.tsx` dengan *Web Share API*.
- [ ] Deploy ke Vercel, isi semua *Environment Variables*, dan uji coba *Add to Home Screen* serta notifikasi di iPhone.