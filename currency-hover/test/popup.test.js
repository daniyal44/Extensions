const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'popup.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const popupSrc = fs.readFileSync(path.join(EXT, 'popup.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(initial, response) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = initial || {};

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'hoverconvert' ? { hoverconvert: store } : {}),
        set: (obj) => { if (obj.hoverconvert) Object.assign(store, obj.hoverconvert); return Promise.resolve(); }
      }
    },
    runtime: {
      sendMessage: () => Promise.resolve(response || { ok: false, error: 'no response' })
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('popup fills the currency select with USD selected', async () => {
  const { window } = setup({});
  await tick();

  const select = window.document.getElementById('home-currency');
  assert.ok(select.options.length > 20);
  assert.equal(select.value, 'USD');
});

test('changing the home currency is saved', async () => {
  const { window, store } = setup({});
  await tick();

  const select = window.document.getElementById('home-currency');
  select.value = 'INR';
  select.dispatchEvent(new window.Event('change', { bubbles: true }));

  assert.ok(await waitFor(() => store.homeCurrency === 'INR'));
  assert.ok(window.document.getElementById('status').textContent.includes('INR'));
});

test('updating rates stores live rates and shows the meta line', async () => {
  const store = {};
  const response = { ok: true, count: 170, updatedAt: 1700000000000 };
  const { window } = setup(store, response);

  // simulate the background writing the new rates before the popup rereads storage
  window.chrome.runtime.sendMessage = () => {
    store.rates = { USD: 1, EUR: 0.9, INR: 83.5 };
    store.updatedAt = response.updatedAt;
    store.source = 'api';
    return Promise.resolve(response);
  };

  window.document.getElementById('update-rates').click();
  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('Rates updated')));
  assert.ok(window.document.getElementById('meta').textContent.includes('Live rates'));
});

test('a failed rate update keeps the fallback message', async () => {
  const { window } = setup({}, { ok: false, error: 'HTTP 500' });
  await tick();

  window.document.getElementById('update-rates').click();
  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('Could not update rates')));
  assert.ok(window.document.getElementById('status').textContent.includes('HTTP 500'));
});
