// Solar calculator popup: read inputs, compute and show results.
(async function () {
  'use strict';

  const L = window.SolarLogic;

  const els = {
    mode: document.getElementById('mode'),
    bill: document.getElementById('bill'),
    price: document.getElementById('price'),
    units: document.getElementById('units'),
    sun: document.getElementById('sun'),
    losses: document.getElementById('losses'),
    panel: document.getElementById('panel'),
    cost: document.getElementById('cost'),
    calculate: document.getElementById('calculate'),
    error: document.getElementById('error'),
    results: document.getElementById('results'),
    billField: document.getElementById('bill-field'),
    priceField: document.getElementById('price-field'),
    unitsField: document.getElementById('units-field')
  };

  function readInput() {
    return {
      mode: els.mode.value,
      monthlyBill: els.bill.value,
      pricePerKwh: els.price.value,
      monthlyUnits: els.units.value,
      sunHours: els.sun.value,
      lossesPercent: els.losses.value,
      panelWatts: els.panel.value,
      costPerWatt: els.cost.value
    };
  }

  function toggleFields() {
    const billMode = els.mode.value === 'bill';
    els.billField.style.display = billMode ? '' : 'none';
    els.priceField.style.display = billMode ? '' : 'none';
    els.unitsField.style.display = billMode ? 'none' : '';
  }

  function renderResult(label, value) {
    const row = document.createElement('div');
    row.className = 'row';
    const left = document.createElement('span');
    left.textContent = label;
    const right = document.createElement('span');
    right.textContent = value;
    row.append(left, right);
    return row;
  }

  function render() {
    toggleFields();

    const result = L.computePlan(readInput());
    if (!result.ok) {
      els.results.textContent = '';
      els.error.textContent = result.errors.join(' ');
      return;
    }

    els.error.textContent = '';
    els.results.textContent = '';

    const input = readInput();
    els.results.append(
      renderResult('Monthly usage', L.formatNumber(result.monthlyKwh, 1) + ' kWh'),
      renderResult('System size', L.formatKw(result.systemKw)),
      renderResult('Panels', result.panels + ' \u00d7 ' + L.formatNumber(input.panelWatts, 0) + ' W'),
      renderResult('Daily per panel', L.formatNumber(result.dailyPerPanel, 2) + ' kWh'),
      renderResult('Annual production', L.formatNumber(result.annualKwh, 0) + ' kWh'),
      renderResult('Offset', L.formatPercent(result.offsetPercent)),
      renderResult('Monthly savings', L.formatNumber(result.monthlySavings, 2)),
      renderResult('Installed cost', L.formatNumber(result.totalCost, 0)),
      renderResult('Payback', L.formatPayback(result.paybackMonths))
    );
  }

  async function saveSettings() {
    const settings = {
      mode: els.mode.value,
      sunHours: Number(els.sun.value),
      lossesPercent: Number(els.losses.value),
      panelWatts: Number(els.panel.value),
      costPerWatt: Number(els.cost.value)
    };
    try {
      await chrome.storage.local.set({ solar: settings });
    } catch (err) {
      // Ignore storage errors.
    }
  }

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveSettings, 300);
  }

  const inputs = [els.mode, els.bill, els.price, els.units, els.sun, els.losses, els.panel, els.cost];
  for (const input of inputs) {
    input.addEventListener('input', () => {
      render();
      scheduleSave();
    });
  }

  els.calculate.addEventListener('click', render);

  try {
    const data = await chrome.storage.local.get('solar');
    const settings = L.normalizeSettings(data.solar);
    els.mode.value = settings.mode;
    els.bill.value = settings.monthlyBill;
    els.price.value = settings.pricePerKwh;
    els.units.value = settings.monthlyUnits;
    els.sun.value = settings.sunHours;
    els.losses.value = settings.lossesPercent;
    els.panel.value = settings.panelWatts;
    els.cost.value = settings.costPerWatt;
  } catch (err) {
    els.bill.value = L.DEFAULTS.monthlyBill;
    els.price.value = L.DEFAULTS.pricePerKwh;
    els.units.value = L.DEFAULTS.monthlyUnits;
    els.sun.value = L.DEFAULTS.sunHours;
    els.losses.value = L.DEFAULTS.lossesPercent;
    els.panel.value = L.DEFAULTS.panelWatts;
    els.cost.value = L.DEFAULTS.costPerWatt;
  }

  render();
})();
