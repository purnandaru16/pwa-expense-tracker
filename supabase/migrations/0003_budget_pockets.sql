-- CatatUang PWA v1.2.0 — Budget Pockets (Pos Budget) & Income Split
-- Fully non-breaking: transactions.pocket_id is nullable so existing v1.x rows remain intact.

-- 1. Master pos budget milik user
CREATE TABLE IF NOT EXISTS public.budget_pockets (
    id               SERIAL PRIMARY KEY,
    user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name             VARCHAR(50) NOT NULL,
    icon             VARCHAR(30) NOT NULL DEFAULT 'wallet',
    color            VARCHAR(7)  NOT NULL DEFAULT '#18181B',
    rollover_enabled BOOLEAN     NOT NULL DEFAULT FALSE, -- FALSE = reset bulanan (default), TRUE = bawa sisa ke bulan depan
    is_active        BOOLEAN     NOT NULL DEFAULT TRUE,
    sort_order       INT         NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_budget_pockets_user_active
    ON public.budget_pockets (user_id, is_active, sort_order, id);

DROP TRIGGER IF EXISTS trg_budget_pockets_updated_at ON public.budget_pockets;
CREATE TRIGGER trg_budget_pockets_updated_at
    BEFORE UPDATE ON public.budget_pockets
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 2. Catatan pemasukan bulanan
CREATE TABLE IF NOT EXISTS public.incomes (
    id          BIGSERIAL PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    amount      BIGINT NOT NULL CHECK (amount > 0),
    income_date DATE NOT NULL DEFAULT CURRENT_DATE,
    source      VARCHAR(100) NOT NULL,
    note        VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incomes_user_date
    ON public.incomes (user_id, income_date DESC);

DROP TRIGGER IF EXISTS trg_incomes_updated_at ON public.incomes;
CREATE TRIGGER trg_incomes_updated_at
    BEFORE UPDATE ON public.incomes
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 3. Alokasi pemasukan ke masing-masing pos per bulan (YYYY-MM)
CREATE TABLE IF NOT EXISTS public.pocket_allocations (
    user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    pocket_id        INT NOT NULL REFERENCES public.budget_pockets(id) ON DELETE CASCADE,
    budget_month     VARCHAR(7) NOT NULL CHECK (budget_month ~ '^\d{4}-\d{2}$'),
    allocated_amount BIGINT NOT NULL DEFAULT 0 CHECK (allocated_amount >= 0),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, pocket_id, budget_month)
);

DROP TRIGGER IF EXISTS trg_pocket_allocations_updated_at ON public.pocket_allocations;
CREATE TRIGGER trg_pocket_allocations_updated_at
    BEFORE UPDATE ON public.pocket_allocations
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- 4. Hubungkan transaksi ke pos budget (opsional / nullable)
ALTER TABLE public.transactions
    ADD COLUMN IF NOT EXISTS pocket_id INT REFERENCES public.budget_pockets(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_user_pocket_date
    ON public.transactions (user_id, pocket_id, transaction_date DESC);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.budget_pockets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pocket_allocations ENABLE ROW LEVEL SECURITY;

-- budget_pockets policies
DROP POLICY IF EXISTS "budget_pockets_select_own" ON public.budget_pockets;
CREATE POLICY "budget_pockets_select_own"
    ON public.budget_pockets FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "budget_pockets_insert_own" ON public.budget_pockets;
CREATE POLICY "budget_pockets_insert_own"
    ON public.budget_pockets FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "budget_pockets_update_own" ON public.budget_pockets;
CREATE POLICY "budget_pockets_update_own"
    ON public.budget_pockets FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "budget_pockets_delete_own" ON public.budget_pockets;
CREATE POLICY "budget_pockets_delete_own"
    ON public.budget_pockets FOR DELETE
    USING (auth.uid() = user_id);

-- incomes policies
DROP POLICY IF EXISTS "incomes_select_own" ON public.incomes;
CREATE POLICY "incomes_select_own"
    ON public.incomes FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "incomes_insert_own" ON public.incomes;
CREATE POLICY "incomes_insert_own"
    ON public.incomes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "incomes_update_own" ON public.incomes;
CREATE POLICY "incomes_update_own"
    ON public.incomes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "incomes_delete_own" ON public.incomes;
CREATE POLICY "incomes_delete_own"
    ON public.incomes FOR DELETE
    USING (auth.uid() = user_id);

-- pocket_allocations policies
DROP POLICY IF EXISTS "pocket_allocations_select_own" ON public.pocket_allocations;
CREATE POLICY "pocket_allocations_select_own"
    ON public.pocket_allocations FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "pocket_allocations_insert_own" ON public.pocket_allocations;
CREATE POLICY "pocket_allocations_insert_own"
    ON public.pocket_allocations FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "pocket_allocations_update_own" ON public.pocket_allocations;
CREATE POLICY "pocket_allocations_update_own"
    ON public.pocket_allocations FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "pocket_allocations_delete_own" ON public.pocket_allocations;
CREATE POLICY "pocket_allocations_delete_own"
    ON public.pocket_allocations FOR DELETE
    USING (auth.uid() = user_id);
