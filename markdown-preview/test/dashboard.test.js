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

async function waitFor(fn, timeout = 1500) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/dashboard.html' });
  const { window } = dom;

  window.chrome = {
    runtime: {
      sendMessage: (message) => Promise.resolve({
        ok: true,
        html: window.MdPreviewLogic.markdownToHtml(message.markdown),
        stats: {
          words: window.MdPreviewLogic.wordCount(message.markdown),
          readingMinutes: window.MdPreviewLogic.readingTime(message.markdown)
        }
      })
    }
  };

  window.eval(logicSrc);
  window.eval(dashboardSrc);
  return window;
}

test('the sample renders headings, code and tables', async () => {
  const window = setup();
  assert.ok(await waitFor(() => window.document.querySelector('#preview h1')));
  assert.ok(window.document.getElementById('preview').innerHTML.includes('<table>'));
  assert.ok(window.document.getElementById('preview').innerHTML.includes('language-js'));
  assert.ok(window.document.getElementById('word-count').textContent.includes('words'));
});

test('typing updates the preview and word count', async () => {
  const window = setup();
  await waitFor(() => window.document.querySelector('#preview h1'));

  const editor = window.document.getElementById('editor');
  editor.value = '# New Heading\n\nBody with **bold** text.';
  editor.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelector('#preview h1') && window.document.querySelector('#preview h1').textContent === 'New Heading'));
  assert.ok(window.document.getElementById('preview').innerHTML.includes('<strong>bold</strong>'));
  assert.ok(window.document.getElementById('word-count').textContent.includes('words'));
});
