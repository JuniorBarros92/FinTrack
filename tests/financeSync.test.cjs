const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const esbuild = require('esbuild');

function createSync() {
  const storage = new Map();
  const calls = [];
  let fail = false;
  const client = {
    from(table) {
      const make = (action, values) => {
        const filters = {};
        const query = {
          eq(key, value) { filters[key] = value; return query; },
          then(resolve) {
            calls.push({ table, action, values, filters: { ...filters } });
            return Promise.resolve({ error: fail ? { message: 'offline' } : null }).then(resolve);
          },
        };
        return query;
      };
      return {
        upsert: (values) => make('upsert', values),
        update: (values) => make('update', values),
        delete: () => make('delete'),
      };
    },
  };
  const source = fs.readFileSync('src/lib/supabaseSync.ts', 'utf8');
  const code = esbuild.transformSync(source, { loader: 'ts', format: 'cjs', target: 'es2022' }).code;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module,
    require(name) {
      if (name === './supabase') return { supabase: client };
      if (name === '../utils/format') return { generateId: () => '11111111-1111-4111-8111-111111111111' };
      throw Error(name);
    },
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
    window: { dispatchEvent() {} },
    Event,
  });
  return { sync: module.exports, storage, calls, setFailure: (value) => { fail = value; } };
}

test('failed edits remain queued and are replayed in order', async () => {
  const { sync, storage, calls, setFailure } = createSync();
  const id = '11111111-1111-4111-8111-111111111111';
  setFailure(true);
  await sync.dbUpdateAccount('user', { id, name: 'Conta', institution: 'Banco',
    type: 'corrente', initialBalance: 100, color: '#000000', accountNumber: '1' });
  assert.equal(JSON.parse(storage.get('fintrack_outbox_v1:user')).length, 1);
  setFailure(false);
  assert.equal(await sync.flushFinanceOutbox('user'), true);
  assert.equal(JSON.parse(storage.get('fintrack_outbox_v1:user')).length, 0);
  assert.equal(calls.at(-1).values.initial_balance, 100);
});

test('new records use the supplied ID for subsequent edits', async () => {
  const { sync, calls } = createSync();
  const id = '11111111-1111-4111-8111-111111111111';
  await sync.dbInsertGoal('user', { name: 'Meta', targetAmount: 500, currentAmount: 0,
    deadline: '2027-12-01', colorToken: 'primary' }, id);
  await sync.dbUpdateGoal('user', { id, name: 'Meta', targetAmount: 600, currentAmount: 10,
    deadline: '2027-12-01', colorToken: 'primary' });
  assert.equal(calls[0].values.id, id);
  assert.equal(calls[1].filters.id, id);
  assert.equal(calls[1].values.target_amount, 600);
});
