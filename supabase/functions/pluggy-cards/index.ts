// FinTrack's authenticated Pluggy adapter. Runs in Supabase Edge Functions.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const finite = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

function categoryFor(description: string): string {
  const text = description.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/gasolina|posto|combustivel|etanol|shell|ipiranga/.test(text)) return "Gasolina";
  if (/mercado|supermerc|atacad|assai|carrefour|pao de acucar/.test(text)) return "Mercado";
  if (/farmacia|drogaria|drogasil/.test(text)) return "Farmácia";
  if (/uber|99pop|taxi|onibus|metro/.test(text)) return "Transporte";
  if (/ifood|delivery|rappi/.test(text)) return "Delivery";
  if (/restaurante|lanch|padaria|cafe/.test(text)) return "Alimentação";
  return "Outros";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Método inválido." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const passportItem = Deno.env.get("PLUGGY_PASSPORT_ITEM_ID");
  const passportUser = Deno.env.get("PLUGGY_PASSPORT_USER_ID");
  const authorization = req.headers.get("Authorization") ?? "";
  if (!url || !anon || !authorization.startsWith("Bearer ")) return json({ error: "Entre na sua conta." }, 401);
  try {
    const dbHeaders = { apikey: anon, Authorization: authorization, "Content-Type": "application/json" };
    const userResponse = await fetch(`${url}/auth/v1/user`, { headers: dbHeaders });
    if (!userResponse.ok) return json({ error: "Sessão expirada. Entre novamente." }, 401);
    const user = await userResponse.json();
    if (!user.id || !uuid.test(user.id)) return json({ error: "Sessão inválida." }, 401);
    const body = await req.json();
    const db = async (path: string, method = "GET", data?: unknown) => {
      const res = await fetch(`${url}/rest/v1/${path}`, {
        method, headers: { ...dbHeaders, Prefer: "resolution=merge-duplicates,return=representation" },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const table = path.split("?")[0];
        const code = String(detail.code ?? "");
        if (["42P01", "42703", "PGRST204", "PGRST205"].includes(code)) {
          throw new Error(`A tabela ou coluna de ${table} está ausente no Supabase. Confira as migrações 002 e 003 do Passport. Código: ${code}.`);
        }
        if (code === "42501") {
          throw new Error(`O Supabase negou acesso a ${table}. Confira as permissões e políticas RLS. Código: 42501.`);
        }
        if (code === "42P10") {
          throw new Error(`Falta o índice de sincronização de ${table} no Supabase. Confira a migração 002 do Pluggy. Código: 42P10.`);
        }
        throw new Error(`Falha no Supabase ao acessar ${table}${code ? ` (código ${code})` : ` (HTTP ${res.status})`}. Confira a estrutura e as permissões.`);
      }
      return res.status === 204 ? null : res.json();
    };
    if (body.action === "list") {
      return json({ connections: await db(`bank_connections?user_id=eq.${user.id}&select=*`) });
    }
    if (body.action === "passport") {
      if (!passportItem || !uuid.test(passportItem) || passportUser !== user.id) {
        return json({ error: "Configure o Item ID e o ID do usuário do Passport nos Secrets do Supabase." }, 503);
      }
      body.itemId = passportItem;
      body.action = "sync";
    }
    // Passport credentials can read personal items without a clientUserId.
    // Restrict that path to the explicitly configured FinTrack user and item.
    const isPassport = Boolean(passportItem && passportUser === user.id && body.itemId === passportItem);
    const clientId = Deno.env.get(isPassport ? "PLUGGY_PASSPORT_CLIENT_ID" : "PLUGGY_CLIENT_ID");
    const clientSecret = Deno.env.get(isPassport ? "PLUGGY_PASSPORT_CLIENT_SECRET" : "PLUGGY_CLIENT_SECRET");
    if (!clientId || !clientSecret) return json({ error: "Configure as credenciais da Pluggy no Supabase." }, 503);
    const auth = await fetch("https://api.pluggy.ai/auth", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret }),
    });
    if (!auth.ok) return json({ error: "A Pluggy recusou as credenciais configuradas." }, 502);
    const { apiKey } = await auth.json();
    const pluggy = async (path: string, method = "GET", data?: unknown) => {
      const res = await fetch(`https://api.pluggy.ai${path}`, {
        method, headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
      if (!res.ok) {
        const stage = path.startsWith("/items/") ? "consulta da conexão" :
          path.startsWith("/accounts?") ? "consulta dos cartões" :
          path.startsWith("/v2/transactions?") ? "consulta das compras" :
          path.startsWith("/bills?") ? "consulta da fatura" : "solicitação";
        const hint = res.status === 401 || res.status === 403
          ? " Confira as credenciais do Passport e a conexão selecionada em Acesso via API."
          : res.status === 429 ? " Aguarde alguns minutos antes de tentar novamente." : "";
        throw new Error(`A Pluggy recusou a ${stage} (HTTP ${res.status}).${hint}`);
      }
      return res.status === 204 ? null : res.json();
    };
    if (body.action === "token") {
      let itemId: string | undefined;
      if (body.itemId) {
        if (!uuid.test(body.itemId)) return json({ error: "Conexão inválida." }, 400);
        const item = await pluggy(`/items/${body.itemId}`);
        if (item.clientUserId !== user.id) return json({ error: "Conexão indisponível." }, 403);
        itemId = body.itemId;
      }
      const token = await pluggy("/connect_token", "POST", {
        ...(itemId ? { itemId } : {}), options: { clientUserId: user.id },
      });
      return json({ accessToken: token.accessToken });
    }
    if (!["sync", "refresh", "disconnect"].includes(body.action) || !uuid.test(body.itemId ?? "")) {
      return json({ error: "Solicitação inválida." }, 400);
    }
    const item = await pluggy(`/items/${body.itemId}`);
    if (!isPassport && item.clientUserId !== user.id) return json({ error: "Conexão indisponível." }, 403);
    if (body.action === "disconnect") {
      if (isPassport) {
        await db(`bank_connections?user_id=eq.${user.id}&item_id=eq.${body.itemId}`, "DELETE");
        return json({ disconnected: true });
      }
      await pluggy(`/items/${body.itemId}`, "DELETE");
      await db(`bank_connections?user_id=eq.${user.id}&item_id=eq.${body.itemId}`, "DELETE");
      return json({ disconnected: true });
    }
    if (body.action === "refresh") {
      if (isPassport) return json({ status: item.status });
      const updated = await pluggy(`/items/${body.itemId}`, "PATCH", {});
      return json({ status: updated.status });
    }
    const institution = String(item.connector?.name ?? "Banco").slice(0, 100);
    await db("bank_connections?on_conflict=user_id,item_id", "POST", {
      user_id: user.id, item_id: item.id, institution, source: isPassport ? "passport" : "pluggy",
    });
    if (item.status === "UPDATING" || item.status === "PENDING") return json({ status: "UPDATING" });
    if (item.status !== "UPDATED") {
      return json({ error: "A conexão precisa de atenção. Reconecte o banco pelo botão da conexão." }, 409);
    }
    const accounts: any[] = [];
    for (let page = 1; ; page++) {
      const data = await pluggy(`/accounts?itemId=${item.id}&type=CREDIT&pageSize=500&page=${page}`);
      accounts.push(...(data.results ?? []));
      if (page >= (data.totalPages ?? 1)) break;
    }
    let imported = 0;
    let purchaseWarning: string | null = null;
    for (const account of accounts) {
      const credit = account.creditData ?? {};
      const limit = finite(credit.creditLimit);
      const available = finite(credit.availableCreditLimit);
      const balance = finite(account.balance);
      const brandText = String(credit.brand ?? "").toLowerCase();
      const brand = brandText === "visa" ? "Visa" : brandText === "mastercard" ? "Mastercard" : brandText === "elo" ? "Elo" : "Outro";
      const name = String(account.name || `Cartão ${institution}`).slice(0, 100);
      const last4 = String(account.number ?? "").match(/(\d{4})$/)?.[1] ?? "0000";
      const due = typeof credit.balanceDueDate === "string" ? credit.balanceDueDate.slice(0, 10) : null;
      let latestBill: any = null;
      try {
        const bills = await pluggy(`/bills?accountId=${account.id}&pageSize=500`);
        latestBill = (bills.results ?? []).filter((bill: any) => bill.totalAmountCurrencyCode === "BRL")
          .sort((a: any, b: any) => String(b.dueDate).localeCompare(String(a.dueDate)))[0] ?? null;
      } catch {
        // Some connectors do not provide bills. Keep the bank balance separately.
      }
      const cardRows = await db("credit_cards?on_conflict=user_id,external_account_id", "POST", {
        user_id: user.id, external_account_id: account.id, external_item_id: item.id,
        name, issuer: institution, brand, last4, credit_limit: Math.max(0, limit ?? 0),
        used_amount: Math.max(0, balance ?? 0), closing_day: 25, due_day: due ? Number(due.slice(8, 10)) || 5 : 5,
        color_from: "#1E293B", color_to: "#003824", reported_limit: limit,
        reported_available: available, reported_balance: balance,
        reported_invoice: finite(latestBill?.totalAmount),
        reported_bill_due_date: typeof latestBill?.dueDate === "string" ? latestBill.dueDate.slice(0, 10) : null,
        reported_due_date: due,
        synced_at: new Date().toISOString(),
      });
      const cardId = cardRows[0]?.id;
      if (!cardId) throw new Error("Não foi possível identificar o cartão importado.");
      let after: string | null = null;
      const seen = new Set<string>();
      do {
        const params = new URLSearchParams({ accountId: account.id, pageSize: "500" });
        if (after) params.set("after", after);
        let page: any;
        try {
          page = await pluggy(`/v2/transactions?${params}`);
        } catch (error) {
          purchaseWarning = error instanceof Error ? error.message : "Não foi possível consultar as compras.";
          break;
        }
        const rows = (page.results ?? []).flatMap((tx: any) => {
          const amount = finite(tx.amount);
          const description = String(tx.description || "Compra no cartão").slice(0, 250);
          const date = String(tx.date ?? "").slice(0, 10);
          if (!tx.id || !amount || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
          // Card bill payments are already recorded separately in the bank account.
          if (amount < 0 && /pagamento.*(fatura|cart[aã]o)|payment/i.test(description)) return [];
          return [{
            user_id: user.id, external_id: tx.id, description, amount: Math.abs(amount),
            type: amount > 0 ? "despesa" : "receita",
            category: amount > 0 ? categoryFor(description) : "Estorno de cartão",
            account_name: name, card_id: cardId, tx_date: date,
            status: tx.status === "PENDING" ? "pendente" : "pago", payment_method: "credito",
            icon: amount > 0 ? "credit_card" : "receipt",
          }];
        });
        for (let i = 0; i < rows.length; i += 250) {
          await db("transactions?on_conflict=user_id,external_id", "POST", rows.slice(i, i + 250));
        }
        imported += rows.length;
        after = page.next ? new URL(page.next, "https://api.pluggy.ai").searchParams.get("after") : null;
        if (after && seen.has(after)) throw new Error("Paginação inválida na resposta da Pluggy.");
        if (after) seen.add(after);
      } while (after);
    }
    if (!purchaseWarning) {
      await db(`bank_connections?user_id=eq.${user.id}&item_id=eq.${item.id}`, "PATCH", {
        synced_at: new Date().toISOString(),
      });
    }
    return json({ status: "UPDATED", cards: accounts.length, transactions: imported,
      warning: purchaseWarning ? `Cartões importados. Compras incompletas. ${purchaseWarning}` : undefined });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Falha na integração." }, 502);
  }
});
