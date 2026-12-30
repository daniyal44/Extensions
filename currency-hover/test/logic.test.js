const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('detectAmounts reads symbol and code forms', () => {
  const amounts = L.detectAmounts('The jacket costs $1,299.00, the chair is €45,50 and the bag is 750 INR.');
  assert.equal(amounts.length, 3);
  assert.equal(amounts[0].currency, 'USD');
  assert.equal(amounts[0].value, 1299);
  assert.equal(amounts[1].currency, 'EUR');
  assert.equal(amounts[1].value, 45.5);
  assert.equal(amounts[2].currency, 'INR');
  assert.equal(amounts[2].value, 750);
});

test('detectAmounts returns an empty list when no currency appears', () => {
  assert.deepEqual(L.detectAmounts('Plain text with no prices at all'), []);
});

test('parseAmountString handles thousands and decimal commas', () => {
  assert.equal(L.parseAmountString('1,299.00'), 1299);
  assert.equal(L.parseAmountString('45,50'), 45.5);
  assert.equal(L.parseAmountString('1.234,56'), 1234.56);
  assert.equal(L.parseAmountString('1,234'), 1234);
});

test('convertAmount converts through USD and handles missing rates', () => {
  const rates = { USD: 1, EUR: 0.9, INR: 83.5 };
  assert.equal(L.convertAmount(90, 'EUR', 'USD', rates), 100);
  assert.equal(L.convertAmount(100, 'USD', 'USD', rates), 100);
  assert.equal(L.convertAmount(100, 'EUR', 'GBP', rates), null);
  assert.equal(L.convertAmount(null, 'EUR', 'USD', rates), null);
});

test('formatMoney formats values and marks missing data', () => {
  assert.equal(L.formatMoney(12.5, 'USD'), '12.50 USD');
  assert.equal(L.formatMoney(null, 'EUR'), '—');
});

test('findAmountNear picks the amount closest to the caret', () => {
  const text = 'Item A 10 USD and item B €20 total';
  assert.equal(L.findAmountNear(text, 0).currency, 'USD');
  assert.equal(L.findAmountNear(text, 25).currency, 'EUR');
});

test('DEFAULT_RATES covers main currencies with USD as 1', () => {
  assert.equal(L.DEFAULT_RATES.USD, 1);
  assert.ok(L.DEFAULT_RATES.EUR > 0);
  assert.ok(L.DEFAULT_RATES.INR > 50);
  for (const code of ['USD', 'EUR', 'INR', 'PKR', 'JPY']) assert.ok(L.DEFAULT_RATES[code] > 0);
});
