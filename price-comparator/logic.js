// Pure helpers shared by the popup, the service worker and the node tests.
(function (root) {
  'use strict';

  const RETAILERS = [
    { id: 'amazon', name: 'Amazon' },
    { id: 'walmart', name: 'Walmart' },
    { id: 'ebay', name: 'eBay' },
    { id: 'bestbuy', name: 'Best Buy' }
  ];

  function hashString(text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function normalizeText(value) {
    return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function round2(value) {
    return Math.round(value * 100) / 100;
  }

  function parseProduct(input) {
    const source = input || {};
    const title = String(source.title || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!title) return { ok: false, error: 'Product title is required.' };

    let price = null;
    if (source.price !== undefined && source.price !== null && String(source.price).trim() !== '') {
      price = Number(source.price);
      if (!Number.isFinite(price) || price < 0) return { ok: false, error: 'Enter a valid price.' };
    }

    const url = String(source.url || '').slice(0, 2000);
    if (url && !/^https?:\/\//i.test(url)) return { ok: false, error: 'URL must start with http:// or https://' };

    return {
      ok: true,
      product: {
        title: title,
        brand: String(source.brand || '').slice(0, 100),
        model: String(source.model || '').slice(0, 200),
        price: price,
        currency: String(source.currency || 'USD').slice(0, 3).toUpperCase(),
        url: url,
        site: String(source.site || '').slice(0, 100)
      }
    };
  }

  // Deterministic demo prices: no network, no keys. Same input -> same prices.
  function createMockPrices(product, now) {
    const base = product.price && product.price > 0 ? product.price : 99.99;
    const seed = hashString(normalizeText(product.title) + '|' + (product.model || ''));
    const results = RETAILERS.map((retailer) => {
      const jitter = 0.82 + (hashString(seed + ':' + retailer.id) % 1000) / 1000 * 0.36;
      return {
        id: retailer.id,
        name: retailer.name,
        price: round2(base * jitter),
        currency: product.currency,
        demo: true,
        checkedAt: now || Date.now()
      };
    });
    return results.sort((a, b) => a.price - b.price);
  }

  function bestPrice(results) {
    return (results && results.length) ? results[0] : null;
  }

  function percentDiff(baseline, other) {
    if (!baseline || !other) return null;
    return round2(((other - baseline) / baseline) * 100);
  }

  function meetsTarget(price, target) {
    const numeric = Number(target);
    if (!Number.isFinite(numeric)) return false;
    return Number(price) <= numeric;
  }

  function formatMoney(value, currency) {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'No price';
    return Number(value).toFixed(2) + (currency ? ' ' + currency : '');
  }

  const api = {
    RETAILERS: RETAILERS,
    hashString: hashString,
    normalizeText: normalizeText,
    parseProduct: parseProduct,
    createMockPrices: createMockPrices,
    bestPrice: bestPrice,
    percentDiff: percentDiff,
    meetsTarget: meetsTarget,
    formatMoney: formatMoney
  };

  root.PriceScoutLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
