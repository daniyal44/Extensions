const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const base = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(base, 'popup.html'), 'utf8');
const logicSource = fs.readFileSync(path.join(base, 'logic.js'), 'utf8');
const popupSource = fs.readFileSync(path.join(base, 'popup.js'), 'utf8');

async function waitFor(fn, timeoutMs = 2000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (fn()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return false;
}

function setup(overrides) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;

  window.chrome = {
    storage: {
      local: {
        get: async (key) => ({ solar: overrides && overrides.settings ? overrides.settings : undefined }),
        set: async () => {}
      }
    }
  };

  window.eval(logicSource);
  window.eval(popupSource);
  return dom;
}

test('popup renders results for default settings', async () => {
  const dom = setup({});
  const { document } = dom.window;
  await new Promise((resolve) => setTimeout(resolve, 10));

  const rendered = await waitFor(() => document.getElementById('results').children.length > 0);
  assert.ok(rendered, 'popup should render results');
  const results = document.getElementById('results').textContent;
  assert.ok(!document.getElementById('error').textContent, 'no error expected');
  assert.ok(results.includes('System size'));
  assert.ok(results.includes('Panels'));
  assert.ok(results.includes('Payback'));
  assert.ok(parseFloat(document.getElementById('sun').value) > 0);
});

test('popup shows an error when the bill is zero', async () => {
  const dom = setup({});
  const { document } = dom.window;
  assert.ok(await waitFor(() => document.getElementById('results').children.length > 0), 'popup should load defaults');
  const bill = document.getElementById('bill');
  bill.value = '0';
  bill.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.ok(document.getElementById('error').textContent.toLowerCase().includes('bill'));
  assert.equal(document.getElementById('results').textContent, '');
});
