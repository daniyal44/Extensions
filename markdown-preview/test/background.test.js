const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup() {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const listeners = { message: [] };

  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    runtime: { onMessage: { addListener: (fn) => listeners.message.push(fn) } }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, listeners };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('render converts markdown and returns stats', async () => {
  const { listeners } = setup();
  const response = await ask(listeners, { type: 'render', markdown: '# Hi\n\nSome **text**.' });

  assert.equal(response.ok, true);
  assert.ok(response.html.includes('<h1 id="hi">Hi</h1>'));
  assert.ok(response.html.includes('<strong>text</strong>'));
  assert.ok(response.stats.words > 0);
  assert.ok(response.stats.readingMinutes >= 1);
});

test('empty markdown renders an empty document with zero words', async () => {
  const { listeners } = setup();
  const response = await ask(listeners, { type: 'render', markdown: '   ' });

  assert.equal(response.ok, true);
  assert.equal(response.html, '');
  assert.equal(response.stats.words, 0);
  assert.equal(response.stats.readingMinutes, 1);
});
