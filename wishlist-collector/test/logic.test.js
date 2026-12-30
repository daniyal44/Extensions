const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('parsePrice handles plain, comma and mixed formats', () => {
  assert.equal(L.parsePrice('1299'), 1299);
  assert.equal(L.parsePrice('$1,299.00'), 1299);
  assert.equal(L.parsePrice('€45,50'), 45.5);
  assert.equal(L.parsePrice('1.234,56'), 1234.56);
  assert.equal(L.parsePrice('  $ 9.99 '), 9.99);
  assert.equal(L.parsePrice(''), null);
  assert.equal(L.parsePrice('abc'), null);
  assert.equal(L.parsePrice('-5'), null);
});

test('normalizeItem requires a title and rejects bad prices or urls', () => {
  assert.equal(L.normalizeItem({ title: '   ' }).ok, false);
  assert.equal(L.normalizeItem({ title: 'Thing', price: 'abc' }).ok, false);
  assert.equal(L.normalizeItem({ title: 'Thing', url: 'javascript:alert(1)' }).ok, false);
  assert.equal(L.normalizeItem({ title: 'Thing', image: 'not-a-url' }).ok, false);

  const result = L.normalizeItem({
    title: '  Headphones   ',
    price: '$99.99',
    currency: 'usd',
    list: 'Gifts',
    note: 'for birthday'
  });
  assert.equal(result.ok, true);
  assert.equal(result.item.title, 'Headphones');
  assert.equal(result.item.price, 99.99);
  assert.equal(result.item.currency, 'USD');
  assert.equal(result.item.list, 'Gifts');
  assert.equal(result.item.note, 'for birthday');
  assert.equal(result.item.createdAt, result.item.createdAt);
});

test('normalizeItem defaults the list to Default and leaves price empty', () => {
  const result = L.normalizeItem({ title: 'Cable' });
  assert.equal(result.ok, true);
  assert.equal(result.item.list, 'Default');
  assert.equal(result.item.price, null);
  assert.equal(result.item.url, '');
});

test('addItem and removeItem update the collection', () => {
  const a = L.normalizeItem({ title: 'A' }).item;
  const b = L.normalizeItem({ title: 'B' }).item;
  const combined = L.addItem([], a);
  assert.equal(combined.length, 1);
  const both = L.addItem(combined, b);
  assert.equal(both.length, 2);
  assert.equal(L.removeItem(both, a.id).length, 1);
  assert.equal(L.removeItem(both, 'nope').length, 2);
});

test('moveItem changes only the target item', () => {
  const a = L.normalizeItem({ title: 'A', list: 'Gifts' }).item;
  const b = L.normalizeItem({ title: 'B', list: 'Default' }).item;
  const moved = L.moveItem([a, b], a.id, 'Books');
  assert.equal(moved[0].list, 'Books');
  assert.equal(moved[1].list, 'Default');
});

test('filterByList and sortItems order correctly', () => {
  const items = [
    { id: '1', title: 'Zed', price: 30, list: 'Gifts', createdAt: 1 },
    { id: '2', title: 'Alpha', price: null, list: 'Default', createdAt: 3 },
    { id: '3', title: 'Beta', price: 10, list: 'Gifts', createdAt: 2 }
  ];
  assert.deepEqual(L.filterByList(items, 'Gifts').map((i) => i.id), ['1', '3']);
  assert.equal(L.filterByList(items, 'All').length, 3);
  assert.deepEqual(L.sortItems(items, 'price-asc').map((i) => i.id), ['3', '1', '2']);
  assert.deepEqual(L.sortItems(items, 'title').map((i) => i.id), ['2', '3', '1']);
  assert.deepEqual(L.sortItems(items, 'newest').map((i) => i.id), ['2', '3', '1']);
});

test('formatPrice handles missing prices and currencies', () => {
  assert.equal(L.formatPrice(null, 'USD'), 'No price');
  assert.equal(L.formatPrice(99.5, 'USD'), '99.50 USD');
  assert.equal(L.formatPrice(99.5, ''), '99.50');
});
