// HoverConvert popup: choose home currency and refresh rates.
(function () {
  'use strict';

  const L = window.HoverConvertLogic;
  const KEY = 'hoverconvert';

  const els = {
    currency: document.getElementById('home-currency'),
    update: document.getElementById('update-rates'),
    status: document.getElementById('status'),
    meta: document.getElementById('meta')
  };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function renderMeta(store) {
    const rates = store.rates || L.DEFAULT_RATES;
    if (!store.updatedAt) {
      els.meta.textContent = 'Fallback rates loaded (not live).';
      return;
    }
    const when = new Date(store.updatedAt).toLocaleString();
    const source = store.source === 'api' ? 'Live rates' : 'Fallback rates';
    els.meta.textContent = source + ' updated ' + when + ' · ' + Object.keys(rates).length + ' currencies';
  }

  function fillSelect(selected) {
    els.currency.innerHTML = '';
    for (const code of L.CURRENCIES) {
      const option = document.createElement('option');
      option.value = code;
      option.textContent = code;
      els.currency.appendChild(option);
    }
    els.currency.value = selected;
  }

  async function load() {
    const data = await chrome.storage.local.get(KEY);
    const store = data[KEY] || {};
    fillSelect(store.homeCurrency || 'USD');
    renderMeta(store);
  }

  els.currency.addEventListener('change', async () => {
    const data = await chrome.storage.local.get(KEY);
    const store = data[KEY] || {};
    store.homeCurrency = els.currency.value;
    await chrome.storage.local.set({ [KEY]: store });
    setStatus('Home currency set to ' + els.currency.value + '.');
  });

  els.update.addEventListener('click', async () => {
    setStatus('Updating rates...');
    const result = await chrome.runtime.sendMessage({ type: 'refresh-rates' })
      .catch(() => ({ ok: false, error: 'No background response' }));

    if (result && result.ok) {
      setStatus('Rates updated (' + result.count + ' currencies).');
      const data = await chrome.storage.local.get(KEY);
      renderMeta(data[KEY] || {});
      return;
    }
    setStatus('Could not update rates: ' + (result && result.error ? result.error : 'unknown error') + '. Using cached or fallback rates.');
  });

  load().catch(() => setStatus('Could not load settings.'));
})();
