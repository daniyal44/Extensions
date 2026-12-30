// Pure helpers for currency detection and conversion.
(function (root) {
  'use strict';

  const CURRENCIES = [
    'USD', 'EUR', 'GBP', 'INR', 'PKR', 'JPY', 'CAD', 'AUD', 'CNY', 'AED', 'SGD',
    'CHF', 'NZD', 'KRW', 'MXN', 'BRL', 'ZAR', 'SEK', 'NOK', 'DKK', 'PLN', 'TRY',
    'THB', 'IDR', 'MYR', 'PHP', 'VND', 'CZK', 'HUF', 'ILS'
  ];

  const SYMBOLS = { '$': 'USD', '€': 'EUR', '£': 'GBP', '₹': 'INR', '¥': 'JPY', '₩': 'KRW' };

  // Approximate fallback rates (units per USD). The extension replaces these with
  // live rates from the free API when it can reach it.
  const DEFAULT_RATES = {
    USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.5, PKR: 280, JPY: 150, CAD: 1.36,
    AUD: 1.5, CNY: 7.25, AED: 3.67, SGD: 1.34, CHF: 0.88, NZD: 1.64, KRW: 1350,
    MXN: 18.5, BRL: 5.4, ZAR: 18.5, SEK: 10.6, NOK: 10.7, DKK: 6.9, PLN: 3.95,
    TRY: 32, THB: 33, IDR: 16000, MYR: 4.5, PHP: 57, VND: 25000, CZK: 21,
    HUF: 350, ILS: 3.7
  };

  const AMOUNT = String.raw`(\d{1,3}(?:[,\s]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)`;
  const CODE_LIST = CURRENCIES.join('|');

  const PATTERNS = [
    { re: new RegExp('([$€£₹¥₩])\\s*' + AMOUNT, 'g'), currency: (m) => SYMBOLS[m[1]], value: (m) => m[2] },
    { re: new RegExp('\\b(' + CODE_LIST + ')\\s*' + AMOUNT, 'g'), currency: (m) => m[1], value: (m) => m[2] },
    { re: new RegExp(AMOUNT + '\\s*(' + CODE_LIST + ')\\b', 'g'), currency: (m) => m[2], value: (m) => m[1] }
  ];

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function parseAmountString(value) {
    const cleaned = String(value || '').replace(/\s/g, '');
    if (!cleaned) return null;

    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    let normalized = cleaned;

    if (lastComma > -1 && lastDot > -1) {
      normalized = lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
    } else if (lastComma > -1) {
      normalized = /^\d{1,3}(,\d{3})+$/.test(cleaned) ? cleaned.replace(/,/g, '') : cleaned.replace(',', '.');
    } else if (lastDot > -1) {
      normalized = /^\d{1,3}(\.\d{3})+$/.test(cleaned) ? cleaned.replace(/\./g, '') : cleaned;
    }

    const number = Number(normalized);
    return Number.isFinite(number) ? number : null;
  }

  function detectAmounts(text) {
    const source = String(text || '');
    const found = [];
    const seen = new Set();

    for (const pattern of PATTERNS) {
      pattern.re.lastIndex = 0;
      let match;
      while ((match = pattern.re.exec(source)) !== null) {
        if (match.index === pattern.re.lastIndex) pattern.re.lastIndex++;
        const value = parseAmountString(pattern.value(match));
        if (value === null) continue;
        const currency = String(pattern.currency(match)).toUpperCase();
        if (CURRENCIES.indexOf(currency) === -1) continue;
        const key = match.index + ':' + currency;
        if (seen.has(key)) continue;
        seen.add(key);
        found.push({ value: value, currency: currency, index: match.index, raw: match[0] });
      }
    }

    return found.sort((a, b) => a.index - b.index);
  }

  function findAmountNear(text, offset) {
    const amounts = detectAmounts(text);
    if (!amounts.length) return null;
    const position = Math.abs(Number(offset) || 0);
    let best = amounts[0];
    let bestDistance = Infinity;
    for (const item of amounts) {
      const distance = Math.abs(item.index - position);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = item;
      }
    }
    return best;
  }

  // rates are units per USD (e.g. USD: 1, EUR: 0.92).
  function convertAmount(amount, from, to, rates) {
    if (amount === null || amount === undefined || amount === '') return null;
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 0) return null;
    const source = rates || {};
    const fromRate = Number(source[from]);
    const toRate = Number(source[to]);
    if (!Number.isFinite(fromRate) || !Number.isFinite(toRate) || fromRate <= 0 || toRate <= 0) return null;
    return round2((value / fromRate) * toRate);
  }

  function formatMoney(value, currency) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
    return Number(value).toFixed(2) + (currency ? ' ' + currency : '');
  }

  const api = {
    CURRENCIES: CURRENCIES,
    SYMBOLS: SYMBOLS,
    DEFAULT_RATES: DEFAULT_RATES,
    parseAmountString: parseAmountString,
    detectAmounts: detectAmounts,
    findAmountNear: findAmountNear,
    convertAmount: convertAmount,
    formatMoney: formatMoney
  };

  root.HoverConvertLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
