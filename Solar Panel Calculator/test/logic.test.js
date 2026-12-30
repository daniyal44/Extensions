const test = require('node:test');
const assert = require('node:assert');
const L = require('../logic.js');

const base = {
  mode: 'bill',
  monthlyBill: 5000,
  pricePerKwh: 20,
  monthlyUnits: 300,
  sunHours: 5,
  lossesPercent: 15,
  panelWatts: 400,
  costPerWatt: 12
};

test('bill mode converts bill to kWh and computes system size', () => {
  const r = L.computePlan(base);
  assert.equal(r.ok, true);
  assert.equal(r.mode, 'bill');
  assert.ok(Math.abs(r.monthlyKwh - 250) < 1e-9);
  assert.ok(Math.abs(r.systemKw - (250 / 30 / 5) / 0.85) < 1e-9);
  assert.equal(r.panels, 5);
  assert.ok(Math.abs(r.annualKwh - r.systemKw * 5 * 365 * 0.85) < 1e-9);
});

test('units mode uses monthly kWh directly and ignores bill fields', () => {
  const r = L.computePlan(Object.assign({}, base, { mode: 'units', monthlyUnits: 300, monthlyBill: 0, pricePerKwh: 0 }));
  assert.equal(r.ok, true);
  assert.equal(r.mode, 'units');
  assert.ok(Math.abs(r.monthlyKwh - 300) < 1e-9);
  assert.ok(r.systemKw > 0);
});

test('higher losses require a larger system', () => {
  const low = L.computePlan(Object.assign({}, base, { lossesPercent: 0 }));
  const high = L.computePlan(Object.assign({}, base, { lossesPercent: 40 }));
  assert.ok(high.systemKw > low.systemKw);
  assert.ok(high.totalCost > low.totalCost);
  assert.ok(high.panels >= low.panels);
});

test('panel count rounds up and never goes below one', () => {
  const normal = L.computePlan(Object.assign({}, base, { monthlyBill: 100000, pricePerKwh: 1, sunHours: 1, lossesPercent: 0 }));
  assert.ok(normal.panels > 1);

  const tiny = L.computePlan(Object.assign({}, base, { mode: 'units', monthlyUnits: 1, panelWatts: 800 }));
  assert.equal(tiny.panels, 1);
  assert.ok(tiny.systemKw > 0);
});

test('payback is zero for free panels and grows with cost per watt', () => {
  const free = L.computePlan(Object.assign({}, base, { costPerWatt: 0 }));
  assert.equal(free.paybackMonths, 0);

  const expensive = L.computePlan(Object.assign({}, base, { costPerWatt: 100 }));
  const cheap = L.computePlan(Object.assign({}, base, { costPerWatt: 10 }));
  assert.ok(expensive.paybackMonths > cheap.paybackMonths);
});

test('invalid inputs are rejected with specific errors', () => {
  const cases = [
    { name: 'zero bill', patch: { monthlyBill: 0 }, message: 'bill' },
    { name: 'zero price', patch: { pricePerKwh: 0 }, message: 'price per kWh' },
    { name: 'zero units', patch: { mode: 'units', monthlyUnits: 0 }, message: 'units' },
    { name: 'sun hours', patch: { sunHours: 20 }, message: 'Sun hours' },
    { name: 'losses', patch: { lossesPercent: 90 }, message: 'Losses' },
    { name: 'panel wattage', patch: { panelWatts: 10 }, message: 'Panel wattage' },
    { name: 'cost', patch: { costPerWatt: -1 }, message: 'Cost per watt' }
  ];

  for (const c of cases) {
    const r = L.computePlan(Object.assign({}, base, c.patch));
    assert.equal(r.ok, false, c.name);
    assert.ok(r.errors.some((e) => e.toLowerCase().includes(c.message.toLowerCase())), c.name + ': ' + r.errors.join(' | '));
  }
});

test('normalizeSettings defaults and clamps out-of-range values', () => {
  const s = L.normalizeSettings({ sunHours: 20, lossesPercent: -5, panelWatts: 2000, costPerWatt: 9999, monthlyBill: -10 });
  assert.equal(s.sunHours, 8);
  assert.equal(s.lossesPercent, 0);
  assert.equal(s.panelWatts, 800);
  assert.equal(s.costPerWatt, 500);
  assert.equal(s.monthlyBill, L.DEFAULTS.monthlyBill);

  const d = L.normalizeSettings(undefined);
  assert.deepEqual(d, L.DEFAULTS);
});
