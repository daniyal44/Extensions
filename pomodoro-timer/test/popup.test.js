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

function setup() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;

  const store = {
    state: {
      settings: { workMs: 25 * 60000, breakMs: 5 * 60000, longBreakMs: 15 * 60000, longBreakInterval: 4, autoStartBreak: true, autoStartWork: false },
      phase: 'work',
      running: false,
      endsAt: 0,
      remainingMs: 25 * 60000,
      sessions: 0,
      completedFocus: 0
    }
  };

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        const state = store.state;
        if (message.type === 'get-state') {
          return Promise.resolve({
            ok: true,
            state: Object.assign({}, state, {
              remainingMs: state.running ? Math.max(0, state.endsAt - Date.now()) : state.remainingMs
            })
          });
        }
        if (message.type === 'start') {
          state.running = true;
          state.endsAt = Date.now() + state.remainingMs;
          return Promise.resolve({ ok: true, state: state });
        }
        if (message.type === 'pause') {
          state.remainingMs = Math.max(0, state.endsAt - Date.now());
          state.running = false;
          state.endsAt = 0;
          return Promise.resolve({ ok: true, state: state });
        }
        if (message.type === 'reset') {
          state.running = false;
          state.endsAt = 0;
          state.remainingMs = state.settings.workMs;
          return Promise.resolve({ ok: true, state: state });
        }
        if (message.type === 'save-settings') {
          state.settings = {
            workMs: message.settings.workMinutes * 60000,
            breakMs: message.settings.breakMinutes * 60000,
            longBreakMs: message.settings.longBreakMinutes * 60000,
            longBreakInterval: message.settings.longBreakInterval,
            autoStartBreak: message.settings.autoStartBreak,
            autoStartWork: message.settings.autoStartWork
          };
          if (!state.running && state.phase === 'work') state.remainingMs = state.settings.workMs;
          return Promise.resolve({ ok: true, state: state });
        }
        return Promise.resolve({ ok: false, error: 'unknown' });
      }
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('popup shows the countdown and starts on toggle', async (t) => {
  const { window, store } = setup();
  t.after(() => window.__pomoStop());
  await tick();

  assert.ok(await waitFor(() => window.document.getElementById('time').textContent === '25:00'));
  assert.equal(window.document.getElementById('phase').textContent, 'Focus');
  assert.ok(window.document.getElementById('sessions').textContent.includes('0 focus sessions'));

  window.document.getElementById('toggle').click();
  assert.ok(await waitFor(() => window.document.getElementById('toggle').textContent === 'Pause'));
  assert.equal(store.state.running, true);
});

test('saving settings persists the new durations', async (t) => {
  const { window, store } = setup();
  t.after(() => window.__pomoStop());
  await tick();
  await waitFor(() => window.document.getElementById('time').textContent === '25:00');

  window.document.getElementById('workMinutes').value = '30';
  window.document.getElementById('saveSettings').click();

  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('Settings saved.')));
  assert.equal(store.state.settings.workMs, 30 * 60000);
  assert.equal(window.document.getElementById('time').textContent, '30:00');
});
