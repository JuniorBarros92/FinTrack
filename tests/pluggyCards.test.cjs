const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');
const code = transformSync(fs.readFileSync('supabase/functions/pluggy-cards/index.ts', 'utf8'),
  { loader: 'ts', target: 'es2022' }).code;
const user = '11111111-1111-4111-8111-111111111111';
const item = '22222222-2222-4222-8222-222222222222';
const card = '33333333-3333-4333-8333-333333333333';

function setup(owner = user, extraEnv = {}, dbError = null, pluggyFailure = null) {
  let handler;
  const writes = [];
  const fetch = async (url, options = {}) => {
    const path = String(url);
    const reply = (data) => new Response(JSON.stringify(data), { status: 200 });
    if (pluggyFailure && path.includes(pluggyFailure.path)) {
      return new Response('{}', { status: pluggyFailure.status });
    }
    if (path.includes('/auth/v1/user')) return reply({ id: user });
    if (path === 'https://api.pluggy.ai/auth') return reply({ apiKey: 'test' });
    if (path.includes('/items/' + item)) return reply({ id: item, clientUserId: owner, status: 'UPDATED', connector: { name: 'Banco' } });
    if (path.includes('/connect_token')) return reply({ accessToken: 'widget' });
    if (path.includes('/accounts?')) return reply({ results: [{ id: card, name: 'Visa',
      balance: 100, creditData: { brand: 'Visa', creditLimit: 1000, availableCreditLimit: 900 } }], totalPages: 1 });
    if (path.includes('/bills?')) return reply({ results: [{ totalAmount: 90, totalAmountCurrencyCode: 'BRL', dueDate: '2027-01-10' }] });
    if (path.includes('/v2/transactions?')) return reply({ results: [{ id: 'purchase', description: 'Posto Shell',
      amount: 100, date: '2026-12-29T12:00:00Z', status: 'POSTED' }], next: null });
    if (path.includes('/rest/v1/')) {
      if (dbError) return new Response(JSON.stringify({ code: dbError, message: 'internal detail' }), { status: 400 });
      writes.push({ path, body: options.body && JSON.parse(options.body) });
      return reply(path.includes('/credit_cards?') ? [{ id: card }] : []);
    }
    throw Error(path);
  };
  vm.runInNewContext(code, { Deno: { serve: (fn) => { handler = fn; }, env: { get: (key) => ({
    SUPABASE_URL: 'https://example.test', SUPABASE_ANON_KEY: 'anon',
    PLUGGY_CLIENT_ID: 'id', PLUGGY_CLIENT_SECRET: 'secret',
    ...extraEnv,
  })[key] } }, fetch, Response, Request, URL, URLSearchParams });
  const call = (body) => handler(new Request('https://example.test', {
    method: 'POST', headers: { Authorization: 'Bearer test' }, body: JSON.stringify(body),
  }));
  return { call, writes };
}

test('keeps imported cards and reports incomplete purchases when Pluggy rejects transactions', async () => {
  const { call, writes } = setup(user, {}, null, { path: '/v2/transactions?', status: 403 });
  const response = await call({ action: 'sync', itemId: item });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.cards, 1);
  assert.match(body.warning, /consulta das compras.*HTTP 403/);
  assert.ok(writes.some((w) => w.path.includes('/credit_cards?')));
  assert.ok(!writes.some((w) => w.path.includes('bank_connections?user_id=')));
});

test('identifies a rejected card lookup', async () => {
  const { call } = setup(user, {}, null, { path: '/accounts?', status: 403 });
  const response = await call({ action: 'sync', itemId: item });
  assert.match((await response.json()).error, /consulta dos cartões.*HTTP 403/);
});

test('reports a missing Supabase column without exposing database details', async () => {
  const { call } = setup(user, {}, 'PGRST204');
  const response = await call({ action: 'sync', itemId: item });
  const body = await response.json();
  assert.equal(response.status, 502);
  assert.match(body.error, /bank_connections.*PGRST204/);
  assert.doesNotMatch(body.error, /internal detail/);
});

test('imports bank values and purchases using stable external IDs', async () => {
  const { call, writes } = setup();
  const response = await call({ action: 'sync', itemId: item });
  assert.equal(response.status, 200);
  const savedCard = writes.find((w) => w.path.includes('/credit_cards?')).body;
  assert.equal(savedCard.reported_available, 900);
  assert.equal(savedCard.reported_invoice, 90);
  const tx = writes.find((w) => w.path.includes('/transactions?')).body[0];
  assert.equal(tx.external_id, 'purchase');
  assert.equal(tx.category, 'Gasolina');
  assert.equal(tx.card_id, card);
});

test('rejects another user connection', async () => {
  const { call, writes } = setup('44444444-4444-4444-8444-444444444444');
  const response = await call({ action: 'sync', itemId: item });
  assert.equal(response.status, 403);
  assert.equal(writes.length, 0);
});

test('imports only the configured personal Passport item for its owner', async () => {
  const env = { PLUGGY_PASSPORT_ITEM_ID: item, PLUGGY_PASSPORT_USER_ID: user,
    PLUGGY_PASSPORT_CLIENT_ID: 'personal', PLUGGY_PASSPORT_CLIENT_SECRET: 'personal-secret' };
  const { call, writes } = setup(null, env);
  const response = await call({ action: 'passport' });
  assert.equal(response.status, 200);
  assert.equal(writes.find((w) => w.path.includes('/bank_connections?')).body.source, 'passport');
  const denied = setup(null, { ...env, PLUGGY_PASSPORT_USER_ID: '44444444-4444-4444-8444-444444444444' });
  assert.equal((await denied.call({ action: 'passport' })).status, 503);
  assert.equal(denied.writes.length, 0);
});
