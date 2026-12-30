// Pure helpers for the solar panel calculator.
(function (root) {
  'use strict';

  const DEFAULTS = {
    mode: 'bill',
    monthlyBill: 5000,
    pricePerKwh: 20,
    monthlyUnits: 300,
    sunHours: 5,
    lossesPercent: 15,
    panelWatts: 400,
    costPerWatt: 12
  };

  const LIMITS = {
    sunHours: [1, 8],
    lossesPercent: [0, 50],
    panelWatts: [100, 800],
    costPerWatt: [0, 500]
  };

  function clamp(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function normalizeSettings(input) {
    const source = input || {};
    const settings = Object.assign({}, DEFAULTS, source);
    return {
      mode: settings.mode === 'units' ? 'units' : 'bill',
      monthlyBill: Number(settings.monthlyBill) > 0 ? Number(settings.monthlyBill) : DEFAULTS.monthlyBill,
      pricePerKwh: Number(settings.pricePerKwh) > 0 ? Number(settings.pricePerKwh) : DEFAULTS.pricePerKwh,
      monthlyUnits: Number(settings.monthlyUnits) > 0 ? Number(settings.monthlyUnits) : DEFAULTS.monthlyUnits,
      sunHours: clamp(settings.sunHours, LIMITS.sunHours[0], LIMITS.sunHours[1]),
      lossesPercent: clamp(settings.lossesPercent, LIMITS.lossesPercent[0], LIMITS.lossesPercent[1]),
      panelWatts: clamp(settings.panelWatts, LIMITS.panelWatts[0], LIMITS.panelWatts[1]),
      costPerWatt: clamp(settings.costPerWatt, LIMITS.costPerWatt[0], LIMITS.costPerWatt[1])
    };
  }

  function computePlan(input) {
    const src = input || {};
    const errors = [];
    const mode = src.mode === 'units' ? 'units' : 'bill';
    const bill = Number(src.monthlyBill);
    const price = Number(src.pricePerKwh);
    const units = Number(src.monthlyUnits);
    const sun = Number(src.sunHours);
    const losses = Number(src.lossesPercent);
    const panelW = Number(src.panelWatts);
    const costPerWatt = Number(src.costPerWatt);

    if (mode === 'bill') {
      if (!(bill > 0)) errors.push('Enter a monthly bill greater than 0.');
      if (!(price > 0)) errors.push('Enter a price per kWh greater than 0.');
    } else if (!(units > 0)) {
      errors.push('Enter monthly units greater than 0.');
    }

    if (!(sun >= LIMITS.sunHours[0] && sun <= LIMITS.sunHours[1])) {
      errors.push('Sun hours must be between ' + LIMITS.sunHours[0] + ' and ' + LIMITS.sunHours[1] + '.');
    }
    if (!(losses >= LIMITS.lossesPercent[0] && losses <= LIMITS.lossesPercent[1])) {
      errors.push('Losses must be between ' + LIMITS.lossesPercent[0] + '% and ' + LIMITS.lossesPercent[1] + '%.');
    }
    if (!(panelW >= LIMITS.panelWatts[0] && panelW <= LIMITS.panelWatts[1])) {
      errors.push('Panel wattage must be between ' + LIMITS.panelWatts[0] + ' and ' + LIMITS.panelWatts[1] + ' W.');
    }
    if (!(costPerWatt >= LIMITS.costPerWatt[0] && costPerWatt <= LIMITS.costPerWatt[1])) {
      errors.push('Cost per watt must be between ' + LIMITS.costPerWatt[0] + ' and ' + LIMITS.costPerWatt[1] + '.');
    }

    if (errors.length) return { ok: false, errors: errors };

    const monthlyKwh = mode === 'bill' ? bill / price : units;
    const lossFactor = 1 - losses / 100;
    const systemKw = (monthlyKwh / 30 / sun) / lossFactor;
    const panels = Math.max(1, Math.ceil((systemKw * 1000) / panelW));
    const dailyPerPanel = (panelW / 1000) * sun * lossFactor;
    const annualKwh = systemKw * sun * 365 * lossFactor;
    const annualUsage = monthlyKwh * 12;
    const offsetPercent = annualUsage > 0 ? (annualKwh / annualUsage) * 100 : 0;
    const monthlySavings = Math.min(monthlyKwh, annualKwh / 12) * price;
    const totalCost = systemKw * 1000 * costPerWatt;
    const paybackMonths = monthlySavings > 0 ? totalCost / monthlySavings : Infinity;

    return {
      ok: true,
      mode: mode,
      monthlyKwh: monthlyKwh,
      systemKw: systemKw,
      panels: panels,
      dailyPerPanel: dailyPerPanel,
      annualKwh: annualKwh,
      offsetPercent: offsetPercent,
      monthlySavings: monthlySavings,
      totalCost: totalCost,
      paybackMonths: Number.isFinite(paybackMonths) ? paybackMonths : null
    };
  }

  function formatNumber(value, digits) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '-';
    return n.toLocaleString(undefined, { minimumFractionDigits: digits || 0, maximumFractionDigits: digits == null ? 2 : digits });
  }

  function formatKw(kw) {
    return formatNumber(kw, 2) + ' kW';
  }

  function formatPercent(value) {
    return formatNumber(value, 1) + '%';
  }

  function formatPayback(months) {
    if (months == null) return 'N/A';
    if (months > 24) return formatNumber(months / 12, 1) + ' years';
    return formatNumber(months, 1) + ' months';
  }

  const api = {
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    clamp: clamp,
    normalizeSettings: normalizeSettings,
    computePlan: computePlan,
    formatNumber: formatNumber,
    formatKw: formatKw,
    formatPercent: formatPercent,
    formatPayback: formatPayback
  };

  root.SolarLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
