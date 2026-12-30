const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('normalizeText and hashString are deterministic', () => {
  assert.equal(L.normalizeText('  Air-Pro   Max '), 'air pro max');
  assert.equal(L.hashString('abc'), L.hashString('abc'));
  assert.notEqual(L.hashString('abc'), L.hashString('abd'));
});

test('parseProduct validates title, price and url', () => {
  const ok = L.parseProduct({ title: '  Headphones  ', price: '99.99', currency: 'usd', url: 'https://shop.example/p/1' });
  assert.equal(ok.ok, true);
  assert.equal(ok.product.title, 'Headphones');
  assert.equal(ok.product.price, 99.99);
  assert.equal(ok.product.currency, 'USD');

  assert.equal(L.parseProduct({ title: '   ' }).ok, false);
  assert.equal(L.parseProduct({ title: 'Thing', price: -1 }).ok, false);
  assert.equal(L.parseProduct({ title: 'Thing', url: 'javascript:alert(1)' }).ok, false);
  assert.equal(L.parseProduct({ title: 'Thing', price: 'abc' }).ok, false);

  const noPrice = L.parseProduct({ title: 'Thing' });
  assert.equal(noPrice.ok, true);
  assert.equal(noPrice.product.price, null);
});

test('createMockPrices returns sorted deterministic demo results', () => {
  const product = { title: 'Wireless Mouse', price: 100, currency: 'USD' };
  const first = L.createMockPrices(product, 1000);
  const second = L.createMockPrices(product, 2000);

  assert.equal(first.length, 4);
  assert.ok(first.every((r) => r.demo === true));
  for (let i = 1; i < first.length; i++) assert.ok(first[i - 1].price <= first[i].price);
  assert.deepEqual(first.map((r) => r.price), second.map((r) => r.price));
  assert.notDeepEqual(
    L.createMockPrices({ title: 'Mechanical Keyboard', price: 100, currency: 'USD' }).map((r) => r.price),
    first.map((r) => r.price)
  );
});

test('bestPrice, percentDiff and meetsTarget behave correctly', () => {
  const results = L.createMockPrices({ title: 'Monitor', price: 200, currency: 'USD' }, 1);
  assert.equal(L.bestPrice(results).price, results[0].price);
  assert.equal(L.bestPrice([]), null);
  assert.equal(L.percentDiff(100, 120), 20);
  assert.equal(L.percentDiff(100, 80), -20);
  assert.equal(L.meetsTarget(100, 120), true);
  assert.equal(L.meetsTarget(120, 100), false);
  assert.equal(L.meetsTarget(100, null), false);
});

test('formatMoney handles missing values and currencies', () => {
  assert.equal(L.formatMoney(null, 'USD'), 'No price');
  assert.equal(L.formatMoney(99.5, 'USD'), '99.50 USD');
  assert.equal(L.formatMoney(99.5, ''), '99.50');
});
