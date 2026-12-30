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

function setup(seed, handler) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = seed || { items: [], lists: ['Default'] };

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'wishcollector' ? { wishcollector: store } : {}),
        set: (obj) => { if (obj.wishcollector) Object.assign(store, obj.wishcollector); return Promise.resolve(); }
      }
    },
    tabs: {
      query: () => Promise.resolve([{ id: 1, url: 'https://shop.example/p/1' }]),
      sendMessage: () => Promise.resolve(handler ? handler() : null)
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('manual add stores the item and renders it', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('title').value = 'Headphones';
  window.document.getElementById('price').value = '$99.99';
  window.document.getElementById('currency').value = 'USD';
  window.document.getElementById('list').value = 'Default';
  window.document.getElementById('add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));

  assert.ok(await waitFor(() => store.items.length === 1));
  assert.equal(store.items[0].title, 'Headphones');
  assert.equal(store.items[0].price, 99.99);
  assert.equal(store.items[0].currency, 'USD');
  assert.ok(await waitFor(() => window.document.querySelectorAll('#item-list li').length === 1));
  assert.ok(window.document.getElementById('item-list').textContent.includes('99.99 USD'));
});

test('filtering by list shows only that list', async () => {
  const { window, store } = setup({
    items: [
      { id: 'a', title: 'Gift item', price: 10, currency: 'USD', image: '', url: '', site: '', list: 'Gifts', note: '', createdAt: 1 },
      { id: 'b', title: 'Home item', price: 20, currency: 'USD', image: '', url: '', site: '', list: 'Home', note: '', createdAt: 2 }
    ],
    lists: ['Default', 'Gifts', 'Home']
  });
  await tick();

  const filter = window.document.getElementById('filter');
  assert.equal(filter.value, 'All');
  assert.equal(window.document.querySelectorAll('#item-list li').length, 2);

  filter.value = 'Gifts';
  filter.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.equal(window.document.querySelectorAll('#item-list li').length, 1);
  assert.ok(window.document.getElementById('item-list').textContent.includes('Gift item'));
});

test('delete removes the item from storage', async () => {
  const { window, store } = setup({
    items: [
      { id: 'a', title: 'Remove me', price: 5, currency: 'USD', image: '', url: '', site: '', list: 'Default', note: '', createdAt: 1 }
    ],
    lists: ['Default']
  });
  await tick();

  window.document.querySelector('#item-list button[data-act="delete"]').click();
  assert.ok(await waitFor(() => store.items.length === 0));
  assert.equal(window.document.querySelectorAll('#item-list li').length, 0);
});

test('adding a new list adds it and filters to it', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('new-list').value = 'Travel';
  window.document.getElementById('add-list').click();

  assert.ok(await waitFor(() => window.document.getElementById('filter').value === 'Travel'));
  assert.ok(window.document.getElementById('filter').textContent.includes('Travel'));
});

test('capturing the current page fills the form and adds with the page url', async () => {
  const { window, store } = setup(null, () => ({
    title: 'Wireless Mouse',
    price: '24.99',
    currency: 'USD',
    image: '',
    url: 'https://shop.example/p/mouse',
    site: 'Shop'
  }));
  await tick();

  window.document.getElementById('capture').click();
  assert.ok(await waitFor(() => window.document.getElementById('title').value === 'Wireless Mouse'));
  assert.equal(window.document.getElementById('price').value, '24.99');

  window.document.getElementById('add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));

  assert.ok(await waitFor(() => store.items.length === 1));
  assert.equal(store.items[0].url, 'https://shop.example/p/mouse');
  assert.equal(store.items[0].site, 'Shop');
  assert.equal(store.items[0].price, 24.99);
});

test('empty title shows an error and does not add', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('add-form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();

  assert.equal(store.items.length, 0);
  assert.ok(window.document.getElementById('status').textContent.includes('required'));
});
