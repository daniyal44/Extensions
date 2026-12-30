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

function setup() {
  const dom = new JSDOM('<!doctype html><html><body><nav>Menu</nav><article><h1>Article</h1><p>This is the first paragraph of the article body.</p><p>This is the second paragraph with enough text to be considered main content.</p></article><footer>Footer</footer></body></html>', {
    runScripts: 'outside-only',
    url: 'https://example.com/article'
  });
  const { window } = dom;

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'reader' ? { reader: {} } : {}),
        set: () => Promise.resolve()
      }
    },
    runtime: {
      sendMessage: () => Promise.resolve({ ok: true, saved: 1 })
    }
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return window;
}

test('the Reader button opens an overlay with the article text', async () => {
  const window = setup();
  await tick();

  const btn = window.document.getElementById('reader-btn');
  assert.ok(btn);
  btn.click();

  assert.ok(await waitFor(() => Boolean(window.document.getElementById('reader-overlay'))));
  const host = window.document.getElementById('reader-overlay');
  const content = host.shadowRoot.querySelector('.content');
  assert.ok(content.textContent.includes('first paragraph of the article body'));
  assert.ok(!content.textContent.includes('Footer'));
});

test('changing the theme applies the dark palette', async () => {
  const window = setup();
  await tick();
  window.document.getElementById('reader-btn').click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('reader-overlay'))));

  const host = window.document.getElementById('reader-overlay');
  const theme = host.shadowRoot.querySelector('.theme');
  theme.value = 'dark';
  theme.dispatchEvent(new window.Event('change', { bubbles: true }));

  assert.equal(host.shadowRoot.querySelector('.content').dataset.theme, 'dark');
});

test('closing the overlay removes it', async () => {
  const window = setup();
  await tick();
  window.document.getElementById('reader-btn').click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('reader-overlay'))));

  const host = window.document.getElementById('reader-overlay');
  host.shadowRoot.querySelector('.close').click();

  assert.equal(window.document.getElementById('reader-overlay'), null);
});
