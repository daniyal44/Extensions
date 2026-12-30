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

function setup(pageHtml, reply) {
  const dom = new JSDOM('<!doctype html><body>' + pageHtml + '</body>', { runScripts: 'outside-only', url: 'https://www.linkedin.com/feed/' });
  const { window } = dom;

  window.chrome = {
    runtime: {
      sendMessage: () => Promise.resolve(reply || { ok: true, text: 'Generated post text', demo: true })
    }
  };

  window.document.execCommand = (command, prove, text) => {
    const editor = window.document.querySelector('[role="textbox"]');
    if (editor) {
      editor.textContent = text;
      editor.dispatchEvent(new window.Event('input', { bubbles: true }));
    }
    return true;
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return { window, dom };
}

test('injecting a button opens a dialog prefilled with the editor text', async () => {
  const { window } = setup('<div role="textbox" contenteditable="true">Hello world</div>');
  await tick();

  const btn = window.document.getElementById('postgenie-btn');
  assert.ok(btn);
  btn.click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('postgenie-dialog'))));

  const dialog = window.document.getElementById('postgenie-dialog');
  assert.equal(dialog.querySelector('#pg-input').value, 'Hello world');
});

test('generate fills the output and insert replaces the editor text', async () => {
  const { window } = setup('<div role="textbox" contenteditable="true">Hello world</div>');
  await tick();

  window.document.getElementById('postgenie-btn').click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('postgenie-dialog'))));

  window.document.getElementById('pg-generate').click();
  assert.ok(await waitFor(() => window.document.getElementById('pg-output').textContent === 'Generated post text'));

  window.document.getElementById('pg-insert').click();
  assert.ok(await waitFor(() => window.document.querySelector('[role="textbox"]').textContent.includes('Generated post text')));
  assert.equal(window.document.getElementById('postgenie-dialog'), null);
});
