-- FinTrack — Migration 002: Row Level Security (RLS) policies & Auth signup trigger

-- Enable RLS on every FinTrack table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies (users can only read/insert/update their own profile)
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Accounts policies
DROP POLICY IF EXISTS "accounts_all_own" ON public.accounts;
CREATE POLICY "accounts_all_own"
  ON public.accounts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Credit cards policies
DROP POLICY IF EXISTS "credit_cards_all_own" ON public.credit_cards;
CREATE POLICY "credit_cards_all_own"
  ON public.credit_cards FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Categories policies
DROP POLICY IF EXISTS "categories_all_own" ON public.categories;
CREATE POLICY "categories_all_own"
  ON public.categories FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Transactions policies
DROP POLICY IF EXISTS "transactions_all_own" ON public.transactions;
CREATE POLICY "transactions_all_own"
  ON public.transactions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Budgets policies
DROP POLICY IF EXISTS "budgets_all_own" ON public.budgets;
CREATE POLICY "budgets_all_own"
  ON public.budgets FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Goals policies
DROP POLICY IF EXISTS "goals_all_own" ON public.goals;
CREATE POLICY "goals_all_own"
  ON public.goals FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Notifications policies
DROP POLICY IF EXISTS "notifications_all_own" ON public.notifications;
CREATE POLICY "notifications_all_own"
  ON public.notifications FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Automatic profile & starter categories creation when a user registers in Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_first_name TEXT;
BEGIN
  v_full_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(COALESCE(NEW.email, 'Usuário'), '@', 1));
  v_first_name := COALESCE(NULLIF(split_part(v_full_name, ' ', 1), ''), 'Usuário');

  INSERT INTO public.profiles (id, full_name, first_name, email, plan)
  VALUES (NEW.id, v_full_name, v_first_name, NEW.email, 'Plano Pessoal')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, type, color, icon)
  VALUES
    (NEW.id, 'Moradia', 'despesa', '#10B981', 'home'),
    (NEW.id, 'Alimentação', 'despesa', '#4D8EFF', 'shopping_cart'),
    (NEW.id, 'Transporte', 'despesa', '#F59E0B', 'directions_car'),
    (NEW.id, 'Lazer', 'despesa', '#FF5451', 'local_activity'),
    (NEW.id, 'Saúde', 'despesa', '#A5ABBF', 'health_and_safety'),
    (NEW.id, 'Salário', 'receita', '#10B981', 'account_balance'),
    (NEW.id, 'Renda extra', 'receita', '#4D8EFF', 'payments'),
    (NEW.id, 'Rendimentos', 'receita', '#F59E0B', 'trending_up')
  ON CONFLICT (user_id, name, type) DO NOTHING;

  INSERT INTO public.accounts (user_id, name, institution, type, initial_balance, color, account_number)
  VALUES (NEW.id, 'Conta Principal', 'Banco', 'corrente', 0, '#10B981', '0001');

  INSERT INTO public.notifications (user_id, message, timestamp_label, tone, is_read)
  VALUES (NEW.id, 'Bem-vindo ao FinTrack! Adicione sua primeira transação para começar.', 'Agora', 'primary', FALSE);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
