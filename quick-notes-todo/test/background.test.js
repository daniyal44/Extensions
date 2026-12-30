const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');

test('toolbar click sends a toggle message to the active tab', () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' });
  const { window } = dom;
  const calls = [];
  let onClicked = null;

  window.chrome = {
    action: { onClicked: { addListener: (fn) => { onClicked = fn; } } },
    tabs: { sendMessage: (tabId, message) => { calls.push({ tabId, message }); return Promise.resolve(); } }
  };

  window.eval(backgroundSrc);
  assert.ok(onClicked, 'action listener should be registered');
  onClicked({ id: 42 });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].tabId, 42);
  assert.equal(calls[0].message.type, 'toggle');
});
