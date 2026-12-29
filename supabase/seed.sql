-- FinTrack — Optional Demo Seed Helper
-- Run in Supabase SQL Editor to populate realistic sample data for a specific user UUID:
--   SELECT public.seed_fintrack_demo('00000000-0000-0000-0000-000000000000');

CREATE OR REPLACE FUNCTION public.seed_fintrack_demo(target_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Accounts
  INSERT INTO public.accounts (user_id, name, institution, type, initial_balance, color, account_number)
  VALUES
    (target_user_id, 'Nubank Conta', 'Nu Pagamentos', 'corrente', 8420.30, '#820AD1', '0001 • 84920-1'),
    (target_user_id, 'Itaú Personalité', 'Itaú Unibanco', 'corrente', 10406.00, '#F59E0B', '3842 • 19402-7'),
    (target_user_id, 'XP Investimentos', 'XP Inc.', 'investimento', 0, '#10B981', '4910293'),
    (target_user_id, 'Cartão Nubank', 'Nubank Ultravioleta', 'carteira', 0, '#4D8EFF', 'Crédito • Final 4821');

  -- Cards
  INSERT INTO public.credit_cards (user_id, name, issuer, brand, last4, credit_limit, used_amount, closing_day, due_day, color_from, color_to)
  VALUES
    (target_user_id, 'Nubank Ultravioleta', 'Nubank', 'Mastercard', '4821', 18000, 3842.60, 31, 7, '#1E293B', '#0F172A'),
    (target_user_id, 'Itaú Black Personalité', 'Itaú', 'Visa', '9034', 25000, 1920.40, 18, 25, '#0F172A', '#003824');

  -- Budgets
  INSERT INTO public.budgets (user_id, category, monthly_limit)
  VALUES
    (target_user_id, 'Moradia', 2600),
    (target_user_id, 'Alimentação', 2000),
    (target_user_id, 'Transporte', 1400),
    (target_user_id, 'Lazer', 1180),
    (target_user_id, 'Saúde', 1000)
  ON CONFLICT (user_id, category) DO NOTHING;

  -- Goals
  INSERT INTO public.goals (user_id, name, target_amount, current_amount, deadline, color_token, description)
  VALUES
    (target_user_id, 'Reserva de emergência', 25000, 18000, '2027-06-30', 'primary', '6 meses de custo de vida aplicado em Tesouro Selic / CDB liquidez diária.'),
    (target_user_id, 'Troca de Notebook', 8000, 7040, '2027-02-15', 'primary', 'Upgrade para estação de trabalho principal.'),
    (target_user_id, 'Viagem Europa', 20000, 9000, '2027-11-10', 'info', 'Roteiro de 15 dias em Portugal, Espanha e Itália.');

  -- Transactions (December 2026 sample)
  INSERT INTO public.transactions (user_id, description, amount, type, category, account_name, tx_date, status, icon, notes)
  VALUES
    (target_user_id, 'Supermercado Pão de Açúcar', 418.90, 'despesa', 'Alimentação', 'Cartão Nubank', '2026-12-28', 'pago', 'shopping_cart', 'Compras da semana'),
    (target_user_id, 'Consultoria UX — Projeto Atlas', 3200.00, 'receita', 'Renda extra', 'Itaú Personalité', '2026-12-26', 'pago', 'payments', 'Segunda parcela entregue'),
    (target_user_id, 'Aluguel Apartamento', 2150.00, 'despesa', 'Moradia', 'Nubank Conta', '2026-12-20', 'pago', 'home', 'Aluguel + condomínio'),
    (target_user_id, 'Posto Ipiranga — Combustível', 245.00, 'despesa', 'Transporte', 'Cartão Nubank', '2026-12-18', 'pago', 'directions_car', NULL),
    (target_user_id, 'Salário Mensal', 9250.00, 'receita', 'Salário', 'Itaú Personalité', '2026-12-05', 'pago', 'account_balance', NULL),
    (target_user_id, 'Energia e Internet Fibra', 291.34, 'despesa', 'Moradia', 'Nubank Conta', '2026-12-04', 'pago', 'bolt', NULL),
    (target_user_id, 'Compras do Mês — Carrefour', 824.40, 'despesa', 'Alimentação', 'Cartão Nubank', '2026-12-04', 'pago', 'shopping_cart', NULL),
    (target_user_id, 'Restaurante Madero & Cafés', 480.00, 'despesa', 'Alimentação', 'Cartão Nubank', '2026-12-03', 'pago', 'restaurant', NULL),
    (target_user_id, 'Uber & Mobilidade', 343.86, 'despesa', 'Transporte', 'Cartão Nubank', '2026-12-03', 'pago', 'directions_car', NULL),
    (target_user_id, 'Seguro Auto & Estacionamento', 560.00, 'despesa', 'Transporte', 'Itaú Personalité', '2026-12-02', 'pago', 'directions_car', NULL),
    (target_user_id, 'Jantar e Cinema de Fim de Ano', 789.36, 'despesa', 'Lazer', 'Cartão Nubank', '2026-12-02', 'pago', 'local_activity', NULL),
    (target_user_id, 'Assinaturas Streaming & Jogos', 215.90, 'despesa', 'Lazer', 'Cartão Nubank', '2026-12-01', 'pago', 'local_activity', NULL),
    (target_user_id, 'Plano de Saúde', 640.00, 'despesa', 'Saúde', 'Itaú Personalité', '2026-12-01', 'pago', 'health_and_safety', NULL),
    (target_user_id, 'Farmácia Drogasil', 221.64, 'despesa', 'Saúde', 'Nubank Conta', '2026-12-01', 'pago', 'health_and_safety', NULL);

  -- Notifications
  INSERT INTO public.notifications (user_id, message, timestamp_label, tone, is_read)
  VALUES
    (target_user_id, 'Fatura Nubank Ultravioleta fecha em 3 dias', 'Hoje, 09:40', 'info', FALSE),
    (target_user_id, 'Orçamento de Lazer atingiu 85% do limite', 'Ontem, 18:15', 'warning', FALSE),
    (target_user_id, 'Meta "Troca de Notebook" chegou a 88%', '26/12/2026', 'primary', FALSE);
END;
$$;
