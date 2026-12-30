-- Allow signed-in users to access only their own bank connections.
ALTER TABLE public.bank_connections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS bank_connections_own ON public.bank_connections;
CREATE POLICY bank_connections_own ON public.bank_connections
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.bank_connections TO authenticated;
