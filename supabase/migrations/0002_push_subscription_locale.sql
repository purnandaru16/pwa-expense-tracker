-- Add per-subscription locale preference so daily Cron Web Push reminders match user language.
ALTER TABLE public.push_subscriptions
    ADD COLUMN IF NOT EXISTS locale VARCHAR(5) NOT NULL DEFAULT 'id'
    CHECK (locale IN ('id', 'en'));
