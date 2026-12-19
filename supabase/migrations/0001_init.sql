-- CatatUang PWA — Initial Schema & Row Level Security (Supabase PostgreSQL)
-- Nominal transaksi menggunakan BIGINT (satuan Rupiah penuh) untuk menghindari galat pembulatan.

-- Helper function for updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- 1. Master kategori pengeluaran
CREATE TABLE IF NOT EXISTS public.categories (
    id          SERIAL PRIMARY KEY,
    user_id     UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL jika kategori default sistem
    name        VARCHAR(50) NOT NULL,
    icon        VARCHAR(30) NOT NULL,   -- Contoh: 'utensils', 'coffee', 'car'
    color       VARCHAR(7)  NOT NULL,   -- Hex color, contoh: '#F97316'
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE
);

-- 2. Catatan transaksi harian
CREATE TABLE IF NOT EXISTS public.transactions (
    id               BIGSERIAL PRIMARY KEY,
    user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id      INT NOT NULL REFERENCES public.categories(id),
    amount           BIGINT NOT NULL CHECK (amount > 0),
    transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
    note             VARCHAR(255),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_date
    ON public.transactions (user_id, transaction_date DESC);

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
    BEFORE UPDATE ON public.transactions
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 3. Penanda "Hari ini tidak ada pengeluaran" (Anti-spam reminder)
CREATE TABLE IF NOT EXISTS public.daily_logs (
    user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    log_date      DATE NOT NULL,
    is_zero_spend BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, log_date)
);

DROP TRIGGER IF EXISTS trg_daily_logs_updated_at ON public.daily_logs;
CREATE TRIGGER trg_daily_logs_updated_at
    BEFORE UPDATE ON public.daily_logs
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 4. Token Web Push perangkat (iPhone / browser)
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    endpoint   TEXT NOT NULL UNIQUE,
    p256dh     TEXT NOT NULL,
    auth       TEXT NOT NULL,
    user_agent VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- categories policies
DROP POLICY IF EXISTS "categories_select_system_or_own" ON public.categories;
CREATE POLICY "categories_select_system_or_own"
    ON public.categories FOR SELECT
    USING (user_id IS NULL OR auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_insert_own" ON public.categories;
CREATE POLICY "categories_insert_own"
    ON public.categories FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_update_own" ON public.categories;
CREATE POLICY "categories_update_own"
    ON public.categories FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_delete_own" ON public.categories;
CREATE POLICY "categories_delete_own"
    ON public.categories FOR DELETE
    USING (auth.uid() = user_id);

-- transactions policies
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
CREATE POLICY "transactions_select_own"
    ON public.transactions FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
CREATE POLICY "transactions_insert_own"
    ON public.transactions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
CREATE POLICY "transactions_update_own"
    ON public.transactions FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;
CREATE POLICY "transactions_delete_own"
    ON public.transactions FOR DELETE
    USING (auth.uid() = user_id);

-- daily_logs policies
DROP POLICY IF EXISTS "daily_logs_select_own" ON public.daily_logs;
CREATE POLICY "daily_logs_select_own"
    ON public.daily_logs FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_logs_insert_own" ON public.daily_logs;
CREATE POLICY "daily_logs_insert_own"
    ON public.daily_logs FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_logs_update_own" ON public.daily_logs;
CREATE POLICY "daily_logs_update_own"
    ON public.daily_logs FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_logs_delete_own" ON public.daily_logs;
CREATE POLICY "daily_logs_delete_own"
    ON public.daily_logs FOR DELETE
    USING (auth.uid() = user_id);

-- push_subscriptions policies
DROP POLICY IF EXISTS "push_subscriptions_select_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_select_own"
    ON public.push_subscriptions FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "push_subscriptions_insert_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_insert_own"
    ON public.push_subscriptions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "push_subscriptions_update_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_update_own"
    ON public.push_subscriptions FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "push_subscriptions_delete_own" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_delete_own"
    ON public.push_subscriptions FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================================
-- Seed 6 Kategori Default Sistem (Idempotent)
-- ============================================================================
INSERT INTO public.categories (user_id, name, icon, color, is_active)
SELECT NULL, v.name, v.icon, v.color, TRUE
FROM (VALUES
    ('Makan & Minum',  'utensils',     '#F97316'),
    ('Kopi & Jajan',   'coffee',       '#8B5CF6'),
    ('Transportasi',   'car',          '#3B82F6'),
    ('Belanja Harian', 'shopping-bag', '#EC4899'),
    ('Tagihan & Rutin','receipt',      '#14B8A6'),
    ('Lainnya',        'package',      '#71717A')
) AS v(name, icon, color)
WHERE NOT EXISTS (
    SELECT 1
    FROM public.categories c
    WHERE c.user_id IS NULL AND c.name = v.name
);
