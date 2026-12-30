-- Diagnóstico somente leitura. Não retorna credenciais nem dados financeiros.
SELECT
  to_regclass('public.bank_connections') IS NOT NULL AS tabela_conexoes,
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'bank_connections' AND column_name = 'source'
  ) AS coluna_origem,
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'credit_cards' AND column_name = 'external_account_id'
  ) AS coluna_cartao,
  EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'transactions' AND column_name = 'external_id'
  ) AS coluna_transacao,
  EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'credit_cards'
      AND indexname = 'credit_cards_external_unique'
  ) AS indice_cartao,
  EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'transactions'
      AND indexname = 'transactions_external_unique'
  ) AS indice_transacao;
