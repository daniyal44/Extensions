const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(initialColors) {
  const dom = new JSDOM('<!doctype html><html><body><div id="target" style="background-color: rgb(0, 128, 0)">target</div></body></html>', {
    runScripts: 'outside-only',
    url: 'https://example.com/'
  });
  const { window } = dom;
  const store = { colors: (initialColors || []).slice() };

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        if (message.type === 'save-color') {
          const hex = window.RulerColorLogic.normalizeHex(message.hex);
          if (!hex) return Promise.resolve({ ok: false, error: 'bad' });
          if (store.colors[0] !== hex) {
            store.colors.unshift(hex);
            store.colors = store.colors.slice(0, 20);
          }
          return Promise.resolve({ ok: true, colors: store.colors });
        }
        if (message.type === 'get-colors') return Promise.resolve({ ok: true, colors: store.colors });
        return Promise.resolve({ ok: false, error: 'unknown' });
      }
    }
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return { window, store };
}

test('panel opens in ruler mode and drag shows a distance', async () => {
  const { window } = setup();
  await tick();

  assert.ok(window.document.getElementById('ruler-panel'));
  assert.equal(window.document.getElementById('mode-ruler').textContent, 'Ruler');

  const doc = window.document;
  doc.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true, clientX: 0, clientY: 0, button: 0 }));
  doc.dispatchEvent(new window.MouseEvent('mousemove', { bubbles: true, clientX: 3, clientY: 4 }));
  doc.dispatchEvent(new window.MouseEvent('mouseup', { bubbles: true, clientX: 3, clientY: 4, button: 0 }));

  assert.ok(await waitFor(() => window.document.getElementById('result').textContent.includes('Distance: 5 px')));
  assert.ok(window.document.getElementById('ruler-label').textContent.includes('5 px'));
});

test('color mode samples an element background and saves it', async () => {
  const { window, store } = setup();
  await tick();

  window.document.getElementById('mode-color').click();

  const target = window.document.getElementById('target');
  target.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 1, clientY: 1 }));

  assert.ok(await waitFor(() => window.document.getElementById('hex').textContent === '#008000'));
  assert.ok(window.document.getElementById('rgb').textContent.includes('0, 128, 0'));
  assert.ok(window.document.getElementById('preview').style.background.toLowerCase().includes('0, 128, 0'));
  assert.deepEqual(store.colors[0], '#008000');
});

test('history renders saved colors from the background', async () => {
  const { window } = setup(['#112233', '#445566']);
  await tick();
  await waitFor(() => window.document.querySelectorAll('#history .history-item').length === 2);
  assert.equal(window.document.querySelectorAll('#history .history-item').length, 2);
  assert.ok(window.document.getElementById('history').textContent.includes('#112233'));
});
