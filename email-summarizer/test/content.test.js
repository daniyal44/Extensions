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

const THREAD = 'Team, the rocket engine test passed on Tuesday. Please send the report to the client by Friday. The report should include all measurements. Thanks for the quick review.';

function setup(reply) {
  const dom = new JSDOM('<!doctype html><html><body><div role="main">' + THREAD + '</div></body></html>', {
    runScripts: 'outside-only',
    url: 'https://mail.google.com/mail/u/0/#inbox'
  });
  const { window } = dom;

  window.chrome = {
    runtime: {
      sendMessage: (message) => {
        const L = window.ThreadPeekLogic;
        return Promise.resolve(reply ? reply(message) : L.summarizeTranscript(message.text, {
          mode: message.mode,
          maxSentences: Number(message.maxSentences) || 3
        }));
      }
    }
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return window;
}

test('button opens a modal prefilled with thread text', async () => {
  const window = setup();
  await tick();

  const btn = window.document.getElementById('threadpeek-btn');
  assert.ok(btn);
  btn.click();

  assert.ok(await waitFor(() => Boolean(window.document.getElementById('threadpeek-modal'))));
  const textarea = window.document.getElementById('tp-text');
  assert.ok(textarea.value.includes('rocket engine test'));
});

test('summarize fills summary and action items', async () => {
  const window = setup();
  await tick();

  window.document.getElementById('threadpeek-btn').click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('threadpeek-modal'))));

  window.document.getElementById('tp-run').click();
  assert.ok(await waitFor(() => window.document.querySelector('#tp-output') && window.document.querySelector('#tp-output').textContent.includes('Summary')));

  const output = window.document.getElementById('tp-output').textContent;
  assert.ok(output.includes('Action items'));
  assert.ok(output.includes('Please send the report'));
  assert.ok(window.document.getElementById('tp-status').textContent.includes('Local summary'));
});
