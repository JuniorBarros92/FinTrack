ALTER TABLE public.bank_connections
  ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'pluggy'
  CHECK (source IN ('pluggy', 'passport'));
