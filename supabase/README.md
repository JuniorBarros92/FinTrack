# Integração Supabase — FinTrack

O app já está pronto para conectar diretamente ao seu projeto **Supabase** (Auth + PostgreSQL com Row Level Security).

## 1. Executar as migrations

### Opção A — Pelo painel do Supabase (SQL Editor)
Execute os arquivos abaixo **nesta ordem**:
1. `supabase/migrations/202612280001_initial_schema.sql`
2. `supabase/migrations/202612280002_rls_and_triggers.sql`
3. `supabase/migrations/202612290001_transaction_payment_method.sql`
4. *(Opcional)* `supabase/seed.sql` e depois rode `SELECT public.seed_fintrack_demo('SEU_USER_UUID');`

### Opção B — Via Supabase CLI
```bash
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push
```

## 2. Configurar as variáveis de ambiente

No seu `.env` local (ou no painel **Secrets** do ambiente), adicione:

```env
VITE_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=SUA_ANON_KEY
```

Assim que essas duas variáveis estiverem configuradas, o FinTrack ativa automaticamente:
- Login e cadastro via **Supabase Auth** (`signInWithPassword` / `signUp` / `signOut`)
- Carregamento e sincronização em tempo real de **perfil, contas, cartões, categorias, transações, orçamentos, metas e notificações** no PostgreSQL com isolamento por usuário (RLS)
- Enquanto as variáveis não estiverem definidas, o app continua funcionando normalmente em modo local (`localStorage`).

## 3. Permitir cadastro sem confirmar e-mail

No painel do Supabase, acesse:
**Authentication → Sign In / Providers → Email** e desative a opção **Confirm email**.

Para liberar usuários que já foram criados antes de desativar a opção, execute no SQL Editor:
```sql
UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email_confirmed_at IS NULL;
```

## Sincronização de alterações

Aplique também a migration 003 em projetos existentes. O aplicativo mantém alterações pendentes no navegador e tenta enviá-las novamente ao recuperar a conexão. Mantenha os dados do navegador até a sincronização terminar.

Para conectar cartões reais pela Pluggy, siga [a configuração da integração](PLUGGY.md).
