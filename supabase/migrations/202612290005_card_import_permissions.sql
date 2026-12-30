-- Permit authenticated users to import and read their own cards and purchases.
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS credit_cards_all_own ON public.credit_cards;
CREATE POLICY credit_cards_all_own ON public.credit_cards
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS transactions_all_own ON public.transactions;
CREATE POLICY transactions_all_own ON public.transactions
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.credit_cards, public.transactions TO authenticated;
