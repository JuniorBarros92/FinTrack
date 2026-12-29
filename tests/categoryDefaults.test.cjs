const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { transformSync } = require('esbuild');
const source = fs.readFileSync('src/data/categoryDefaults.ts', 'utf8');
const code = transformSync(source, { loader: 'ts', format: 'cjs' }).code;
const testModule = { exports: {} };
new Function('module', code)(testModule);
const { getCategoryOptions } = testModule.exports;

test('expense options exist without saved categories', () => {
  const names = getCategoryOptions('despesa', []).map((category) => category.name);
  assert.ok(names.includes('Mercado'));
  assert.ok(names.includes('Gasolina'));
  assert.ok(names.includes('Farmácia'));
});

test('saved categories are preserved without duplicate defaults', () => {
  const options = getCategoryOptions('despesa', [
    { id: '1', name: 'Mercado', type: 'despesa', color: '#123456', icon: 'receipt' },
    { id: '2', name: 'Freelance', type: 'receita', color: '#123456', icon: 'work' },
  ]);
  assert.equal(options.filter((category) => category.name === 'Mercado').length, 1);
  assert.equal(options.find((category) => category.name === 'Mercado').color, '#123456');
  assert.ok(!options.some((category) => category.name === 'Freelance'));
});
