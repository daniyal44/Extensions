const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(EXT, 'dashboard.html'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const dashboardSrc = fs.readFileSync(path.join(EXT, 'dashboard.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(initialEvents) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/dashboard.html' });
  const { window } = dom;
  const store = { events: (initialEvents || []).slice() };

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        if (message.type === 'log-event') {
          const event = window.WebhookRelayLogic.buildEvent(message);
          store.events.unshift(event);
          return Promise.resolve({ ok: true, event: event, count: store.events.length });
        }
        if (message.type === 'list-events') {
          return Promise.resolve({ ok: true, events: window.WebhookRelayLogic.sortEvents(store.events), count: store.events.length });
        }
        if (message.type === 'replay-event') {
          return Promise.resolve({ ok: true, replay: window.WebhookRelayLogic.replayEvent(message.event) });
        }
        if (message.type === 'delete-events') {
          store.events = store.events.filter((event) => !message.ids.includes(event.id));
          return Promise.resolve({ ok: true, events: store.events, count: store.events.length });
        }
        if (message.type === 'clear-events') {
          store.events = [];
          return Promise.resolve({ ok: true, events: store.events, count: 0 });
        }
        return Promise.resolve({ ok: false, error: 'unknown message' });
      }
    }
  };

  window.eval(logicSrc);
  window.eval(dashboardSrc);
  return { window, store };
}

test('sending a webhook logs it and renders a card with action', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('path').value = '/hooks/payments';
  window.document.getElementById('body').value = '{"action":"payment.succeeded","amount":100}';
  window.document.getElementById('send').click();

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 1));
  const card = window.document.querySelector('#list .card');
  assert.ok(card.textContent.includes('/hooks/payments'));
  assert.ok(card.textContent.includes('payment.succeeded'));
  assert.equal(store.events.length, 1);
});

test('filters hide non-matching events', async () => {
  const { window } = setup([
    { id: 'a', receivedAt: new Date(Date.now() - 1000).toISOString(), method: 'POST', path: '/hooks/payments', headers: {}, body: null, rawBody: '', isJson: false, action: 'payment.succeeded', size: 10 },
    { id: 'b', receivedAt: new Date(Date.now() - 2000).toISOString(), method: 'POST', path: '/hooks/users', headers: {}, body: null, rawBody: '', isJson: false, action: 'user.created', size: 10 }
  ]);
  await tick();
  await waitFor(() => window.document.querySelectorAll('#list .card').length === 2);

  const actionFilter = window.document.getElementById('filter-action');
  actionFilter.value = 'user.created';
  actionFilter.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 1));
  assert.ok(window.document.querySelector('#list .card').textContent.includes('user.created'));

  const pathFilter = window.document.getElementById('filter-path');
  pathFilter.value = '/nope';
  pathFilter.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelector('#list .empty').textContent.includes('No events match')));
});

test('replay shows the replay result', async () => {
  const { window } = setup([
    { id: 'evt_1', receivedAt: new Date().toISOString(), method: 'POST', path: '/hooks/payments', headers: {}, body: { action: 'paid' }, rawBody: '{"action":"paid"}', isJson: true, action: 'paid', size: 15 }
  ]);
  await tick();
  await waitFor(() => window.document.querySelector('#list .card'));

  window.document.querySelector('#list .card button').click();
  assert.ok(await waitFor(() => window.document.getElementById('replay-result').textContent.includes('Replayed')));
  assert.ok(window.document.getElementById('replay-result').textContent.includes('200'));
});
