// PriceScout popup: read the current product, show demo comparisons, set a target.
(function () {
  'use strict';

  const L = window.PriceScoutLogic;
  const KEY = 'pricescout';

  const els = {
    product: document.getElementById('product'),
    compare: document.getElementById('compare'),
    results: document.getElementById('results'),
    resultsEmpty: document.getElementById('results-empty'),
    target: document.getElementById('target'),
    setTarget: document.getElementById('set-target'),
    enabled: document.getElementById('enabled'),
    checkMin: document.getElementById('check-min'),
    saveSettings: document.getElementById('save-settings'),
    status: document.getElementById('status')
  };

  const state = { store: null, product: null, results: null };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function persist() {
    return chrome.storage.local.set({ [KEY]: state.store });
  }

  function renderSettings() {
    const settings = state.store.settings;
    els.enabled.checked = Boolean(settings.enabled);
    els.checkMin.value = String(settings.checkMinutes);
    els.target.value = settings.target === null || settings.target === undefined ? '' : String(settings.target);
  }

  function renderResults() {
    els.results.textContent = '';
    if (!state.results || !state.results.length) {
      els.resultsEmpty.hidden = false;
      return;
    }
    els.resultsEmpty.hidden = true;

    state.results.forEach((item, index) => {
      const li = document.createElement('li');
      if (index === 0) li.className = 'best';

      const rank = document.createElement('span');
      rank.className = 'rank';
      rank.textContent = String(index + 1);

      const info = document.createElement('div');
      info.className = 'info';
      const name = document.createElement('div');
      name.className = 'name';
      name.textContent = item.name;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = (index === 0 ? 'Lowest estimate · ' : '') + (item.demo ? 'demo' : 'live');
      info.append(name, meta);

      const price = document.createElement('div');
      price.className = 'price';
      price.textContent = L.formatMoney(item.price, item.currency);

      li.append(rank, info, price);
      els.results.append(li);
    });
  }

  function render() {
    if (!state.product) {
      els.product.textContent = 'No product detected on this page.';
    } else {
      const bits = [state.product.title];
      if (state.product.brand) bits.push(state.product.brand);
      if (state.product.price !== null) bits.push(L.formatMoney(state.product.price, state.product.currency));
      els.product.textContent = bits.join(' · ');
    }
    renderResults();
  }

  async function captureProduct() {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || typeof tab.id !== 'number') return false;

    let raw = null;
    try {
      raw = await chrome.tabs.sendMessage(tab.id, { type: 'get-product' });
    } catch (err) {
      raw = null;
    }
    if (!raw) return false;

    const parsed = L.parseProduct(raw);
    if (!parsed.ok) return false;

    state.product = parsed.product;
    state.store.product = state.product;
    return true;
  }

  async function compare() {
    if (!state.product) {
      setStatus('No product detected. Open a product page and try again.');
      return;
    }
    state.results = L.createMockPrices(state.product, Date.now());
    state.store.lastResults = state.results;
    state.store.lastCheckedAt = Date.now();
    await persist();
    render();
    const best = state.results[0];
    setStatus('Demo estimate for ' + best.name + ': ' + L.formatMoney(best.price, best.currency) + '. Not a live price.');
  }

  async function setTarget() {
    const value = Number(els.target.value);
    if (!Number.isFinite(value) || value <= 0) {
      setStatus('Enter a valid target price.');
      return;
    }
    state.store.settings.target = value;
    await persist();
    const best = state.results && state.results[0];
    if (best && L.meetsTarget(best.price, value)) {
      setStatus('Target reached: ' + best.name + ' at ' + L.formatMoney(best.price, best.currency) + '.');
    } else {
      setStatus('Target set. We will notify when the best price is at or below ' +
        L.formatMoney(value, state.product ? state.product.currency : 'USD') + '.');
    }
  }

  els.compare.addEventListener('click', compare);
  els.setTarget.addEventListener('click', setTarget);

  els.saveSettings.addEventListener('click', async () => {
    state.store.settings.enabled = els.enabled.checked;
    state.store.settings.checkMinutes = Number(els.checkMin.value);
    await persist();
    chrome.runtime.sendMessage({ type: 'settings-changed' }).catch(() => {});
    setStatus('Settings saved.');
  });

  chrome.storage.local.get(KEY).then(async (data) => {
    const store = data[KEY] || {};
    state.store = {
      settings: Object.assign({ enabled: true, checkMinutes: 15, target: null }, store.settings || {}),
      product: null,
      lastResults: null,
      lastCheckedAt: null,
      lastNotified: null
    };
    if (store.product) state.store.product = store.product;
    if (Array.isArray(store.lastResults)) state.store.lastResults = store.lastResults;
    state.results = state.store.lastResults;

    const captured = await captureProduct();
    if (captured) state.store.product = state.product;

    renderSettings();
    render();
    if (!state.product) setStatus('No product detected on this page. Open a product page to see a comparison.');
  });
})();
