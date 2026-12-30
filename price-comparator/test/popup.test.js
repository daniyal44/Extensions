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

function setup(product) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = { pricescout: { settings: { enabled: true, checkMinutes: 15, target: null }, product: null, lastResults: null, lastCheckedAt: null, lastNotified: null } };

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'pricescout' ? { pricescout: store.pricescout } : {}),
        set: (obj) => { if (obj.pricescout) Object.assign(store.pricescout, obj.pricescout); return Promise.resolve(); }
      }
    },
    tabs: {
      query: () => Promise.resolve([{ id: 1, url: 'https://shop.example/p/1' }]),
      sendMessage: () => Promise.resolve(product)
    },
    runtime: {
      sendMessage: () => Promise.resolve({ ok: true })
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('compare renders four demo results with the lowest first', async () => {
  const { window, store } = setup({ title: 'Wireless Mouse', price: 100, currency: 'USD', brand: 'Acme' });
  await tick();

  window.document.getElementById('compare').click();
  assert.ok(await waitFor(() => window.document.querySelectorAll('#results li').length === 4));

  const first = window.document.querySelectorAll('#results li')[0];
  assert.ok(first.classList.contains('best'));
  assert.ok(first.textContent.includes('Lowest estimate'));
  assert.ok(window.document.getElementById('status').textContent.includes('Demo estimate'));
  assert.equal(store.pricescout.lastResults.length, 4);
});

test('setting a high target reports the target as reached', async () => {
  const { window } = setup({ title: 'Monitor', price: 200, currency: 'USD' });
  await tick();

  window.document.getElementById('compare').click();
  await waitFor(() => window.document.querySelectorAll('#results li').length === 4);

  window.document.getElementById('target').value = '100000';
  window.document.getElementById('set-target').click();

  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('Target reached')));
});

test('saving settings persists enable and check interval', async () => {
  const { window, store } = setup({ title: 'Cable', price: 10, currency: 'USD' });
  await tick();

  window.document.getElementById('enabled').checked = false;
  window.document.getElementById('check-min').value = '30';
  window.document.getElementById('save-settings').click();

  assert.ok(await waitFor(() => store.pricescout.settings !== undefined));
  assert.equal(store.pricescout.settings.enabled, false);
  assert.equal(store.pricescout.settings.checkMinutes, 30);
});

test('no product on the page shows a clear message', async () => {
  const { window } = setup(null);
  await tick();

  assert.ok(window.document.getElementById('product').textContent.includes('No product'));
  assert.ok(window.document.getElementById('status').textContent.includes('No product'));

  window.document.getElementById('compare').click();
  assert.ok(window.document.getElementById('status').textContent.includes('No product'));
});
