ALTER TABLE public.credit_cards
  ADD COLUMN IF NOT EXISTS external_account_id TEXT,
  ADD COLUMN IF NOT EXISTS external_item_id TEXT,
  ADD COLUMN IF NOT EXISTS reported_limit NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS reported_available NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS reported_balance NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS reported_invoice NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS reported_bill_due_date DATE,
  ADD COLUMN IF NOT EXISTS reported_due_date DATE,
  ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ;

ALTER TABLE public.credit_cards DROP CONSTRAINT IF EXISTS credit_cards_brand_check;
ALTER TABLE public.credit_cards ADD CONSTRAINT credit_cards_brand_check
  CHECK (brand IN ('Mastercard', 'Visa', 'Elo', 'Outro'));
CREATE UNIQUE INDEX IF NOT EXISTS credit_cards_external_unique
  ON public.credit_cards(user_id, external_account_id);

ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS external_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS transactions_external_unique
  ON public.transactions(user_id, external_id);

CREATE TABLE IF NOT EXISTS public.bank_connections (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  institution TEXT NOT NULL DEFAULT 'Banco',
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);
ALTER TABLE public.bank_connections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS bank_connections_own ON public.bank_connections;
CREATE POLICY bank_connections_own ON public.bank_connections FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
