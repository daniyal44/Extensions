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

function seed(subs) {
  return { subs: subs, settings: { defaultRemindDays: 0, currency: 'USD' } };
}

function setup(initial) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = initial || { subs: {}, settings: { defaultRemindDays: 0, currency: 'USD' } };

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'subtrack' ? { subtrack: store } : {}),
        set: (obj) => { if (obj.subtrack) Object.assign(store, obj.subtrack); return Promise.resolve(); }
      }
    },
    runtime: {
      sendMessage: () => Promise.resolve({ ok: true })
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('adding a subscription stores it and renders it in the list', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('name').value = 'Netflix';
  window.document.getElementById('amount').value = '9.99';
  window.document.getElementById('interval').value = 'monthly';
  window.document.getElementById('next-due').value = '2027-01-01T12:00';
  window.document.getElementById('remind').value = '1';
  window.document.getElementById('form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#subs li').length === 1));
  const sub = Object.values(store.subs)[0];
  assert.equal(sub.name, 'Netflix');
  assert.equal(sub.amount, 9.99);
  assert.equal(sub.interval, 'monthly');
  assert.equal(sub.remindDaysBefore, 1);
  assert.ok(sub.nextDue > 0);
  assert.ok(window.document.getElementById('subs').textContent.includes('Netflix'));
});

test('invalid input shows an error and adds nothing', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('name').value = 'Netflix';
  window.document.getElementById('amount').value = '0';
  window.document.getElementById('next-due').value = '2027-01-01T12:00';
  window.document.getElementById('form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));
  await tick();

  assert.equal(Object.keys(store.subs).length, 0);
  assert.ok(window.document.getElementById('status').textContent.includes('greater than 0'));
});

test('editing loads the subscription and updates it', async () => {
  const existing = { id: 'a1', name: 'Old', amount: 5, currency: 'USD', interval: 'weekly', nextDue: new Date(2026, 0, 10, 12).getTime(), remindDaysBefore: 0, note: '', createdAt: 10, updatedAt: 10 };
  const { window, store } = setup(seed({ a1: existing }));
  await tick();

  window.document.querySelector('#subs button[data-act="edit"]').click();
  assert.equal(window.document.getElementById('name').value, 'Old');
  assert.equal(window.document.getElementById('save').textContent, 'Save changes');

  window.document.getElementById('name').value = 'New';
  window.document.getElementById('form').dispatchEvent(new window.Event('submit', { cancelable: true, bubbles: true }));

  assert.ok(await waitFor(() => store.subs.a1.name === 'New'));
  assert.equal(store.subs.a1.id, 'a1');
  assert.equal(store.subs.a1.createdAt, 10);
  assert.equal(window.document.querySelectorAll('#subs li').length, 1);
});

test('delete removes the subscription', async () => {
  const subs = {
    a1: { id: 'a1', name: 'A', amount: 1, currency: 'USD', interval: 'monthly', nextDue: new Date(2026, 0, 10, 12).getTime(), remindDaysBefore: 0, note: '', createdAt: 1, updatedAt: 1 },
    b1: { id: 'b1', name: 'B', amount: 2, currency: 'USD', interval: 'weekly', nextDue: new Date(2026, 0, 20, 12).getTime(), remindDaysBefore: 0, note: '', createdAt: 2, updatedAt: 2 }
  };
  const { window, store } = setup(seed(subs));
  await tick();

  window.document.querySelector('#subs button[data-act="delete"]').click();
  assert.ok(await waitFor(() => window.document.querySelectorAll('#subs li').length === 1));
  assert.equal(Object.keys(store.subs).length, 1);
});

test('mark paid advances the next due date by one interval', async () => {
  const nextDue = new Date(2026, 0, 31, 12, 0).getTime();
  const subs = { a1: { id: 'a1', name: 'Rent', amount: 1000, currency: 'USD', interval: 'monthly', nextDue: nextDue, remindDaysBefore: 0, note: '', createdAt: 1, updatedAt: 1 } };
  const { window, store } = setup(seed(subs));
  await tick();

  window.document.querySelector('#subs button[data-act="paid"]').click();
  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('advanced')));

  assert.equal(store.subs.a1.nextDue, L_advance(nextDue, 'monthly'));
});

function L_advance(timestamp, interval) {
  const logic = require('../logic.js');
  return logic.advanceDue(timestamp, interval);
}
