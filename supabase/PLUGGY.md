# Conectar cartões reais com a Pluggy

## Teste pessoal com o Pluggy Passport

O botão **Cartões → Importar do Passport** importa uma conexão pessoal para um único usuário do FinTrack. Para outras pessoas, use a integração empresarial descrita abaixo.

1. No [Passport](https://passport.pluggy.ai/), verifique seu CPF se solicitado. Abra **Acesso via API**, habilite o acesso e selecione a conexão Bradesco atualizada. Copie o Client ID, o Client Secret e o Item ID dessa conexão.
2. No Supabase, em **Authentication → Users**, copie o ID (UUID) do seu usuário do FinTrack.
3. Em **Edge Functions → Secrets**, adicione os quatro valores abaixo. Guarde as credenciais apenas no servidor e não use `VITE_`.
   - `PLUGGY_PASSPORT_CLIENT_ID` — Client ID do Passport
   - `PLUGGY_PASSPORT_CLIENT_SECRET` — Client Secret do Passport
   - `PLUGGY_PASSPORT_ITEM_ID` — Item ID da conexão selecionada
   - `PLUGGY_PASSPORT_USER_ID` — UUID do usuário do FinTrack no Supabase
4. No **SQL Editor**, execute o conteúdo de `supabase/migrations/202612290003_passport.sql` após aplicar as migrations 001 e 002, caso ainda não estejam aplicadas.
5. Publique a versão atualizada de `supabase/functions/pluggy-cards/index.ts` na função `pluggy-cards` do mesmo projeto. Publique também a versão atualizada do frontend no Vercel.
6. Entre no FinTrack com o usuário configurado e clique em **Cartões → Importar do Passport**.

O Passport é pessoal. A atualização no FinTrack consulta os dados já coletados pelo Passport. Para renovar o consentimento ou corrigir uma conexão com falha, abra o Passport. A disponibilidade de cartões e faturas depende do banco. Consulte o [guia oficial](https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use).

## Integração empresarial

O botão **Cartões → Conectar banco** usa o Pluggy Connect. A conexão exige uma aplicação Pluggy com acesso aos dados de produção e um projeto Supabase com login funcionando.

## Ativação

1. Crie uma aplicação na Pluggy e solicite acesso aos conectores de produção necessários. Confira a cobertura de cartões do seu banco em https://docs.pluggy.ai/en/docs/connections/credit-cards-coverage. A disponibilidade do Bradesco pessoal não está garantida pela tabela publicada.
2. No Supabase, aplique as migrations pendentes, incluindo `202612290001_transaction_payment_method.sql` e `202612290002_pluggy_cards.sql`.
3. Nas configurações de secrets das Edge Functions do Supabase, cadastre `PLUGGY_CLIENT_ID` e `PLUGGY_CLIENT_SECRET` com os valores da sua aplicação Pluggy. Mantenha esses valores apenas no servidor. Não use prefixo `VITE_`.
4. Publique a função `pluggy-cards` no mesmo projeto Supabase usado pelo FinTrack.
5. Abra o FinTrack, entre com sua conta Supabase e clique em **Cartões → Conectar banco**. Escolha o banco no componente da Pluggy e conclua a autorização oferecida pela instituição.

Com a CLI do Supabase instalada, os passos de publicação podem ser feitos na raiz do projeto.

```sh
supabase login
supabase link --project-ref SEU_PROJECT_REF
supabase db push --remote
supabase functions deploy pluggy-cards --project-ref SEU_PROJECT_REF
```

Revise as migrations listadas pela CLI antes de confirmar. As credenciais podem ser cadastradas pelo painel do Supabase em Edge Functions → Secrets.

## Funcionamento

- O FinTrack importa cartões de crédito, limite disponível, saldo informado, última fatura disponível e compras retornadas pela Pluggy.
- A abertura da tela consulta dados já coletados quando a última importação tem mais de uma hora. **Sincronizar** solicita uma atualização ao banco. A frequência e a disponibilidade dependem da instituição e do plano Pluggy.
- A última fatura pode ser de um ciclo fechado. Algumas instituições não fornecem a fatura aberta. Nesses casos o FinTrack mostra o saldo informado e sinaliza os dados indisponíveis.
- Novas sincronizações usam os identificadores da Pluggy para atualizar os mesmos registros. Cartões cadastrados manualmente continuam separados.
- **Reautorizar** abre a conexão existente. **Desconectar** encerra o consentimento na Pluggy e mantém o histórico já importado no FinTrack.
- A importação depende das informações disponíveis ao conector. Não informe número completo, código de segurança ou senha bancária diretamente no FinTrack.

## Limitações

Esta implementação usa sincronização ao abrir a tela e por ação do usuário. Não inclui webhooks para atualização contínua. Compras pendentes, parcelas e faturas podem aparecer com atraso ou sem vínculo de fatura, conforme a instituição. Valide os resultados contra o aplicativo do banco antes de usá-los para controle financeiro.
