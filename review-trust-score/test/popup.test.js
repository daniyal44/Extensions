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

const good = (n) => ({
  rating: [5, 4, 5, 3, 4][n - 1],
  date: '2024-0' + (n + 1) + '-10',
  text: 'Review number ' + n + ' with enough detail to be useful and specific. ' + n,
  verified: true
});

function setup(pageData) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/popup.html' });
  const { window } = dom;
  const store = {};

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'reviewguard' ? { reviewguard: store } : {}),
        set: (obj) => { if (obj.reviewguard) Object.assign(store, obj.reviewguard); return Promise.resolve(); }
      }
    },
    tabs: {
      query: () => Promise.resolve([{ id: 1 }]),
      sendMessage: () => Promise.resolve(pageData)
    }
  };

  window.eval(logicSrc);
  window.eval(popupSrc);
  return { window, store };
}

test('analyzing a page shows the score and summary', async () => {
  const { window, store } = setup({ reviews: [good(1), good(2), good(3), good(4), good(5)] });
  await tick();

  window.document.getElementById('analyze').click();
  assert.ok(await waitFor(() => !window.document.getElementById('result').hidden));

  assert.equal(window.document.getElementById('score').textContent, '100');
  assert.ok(window.document.getElementById('summary').textContent.includes('5 reviews'));
  assert.ok(window.document.getElementById('summary').textContent.includes('5 verified'));
  assert.equal(window.document.querySelectorAll('#breakdown li').length, 0);
  assert.equal(store.last.result.score, 100);
});

test('pasting reviews analyzes them immediately', async () => {
  const { window } = setup(null);
  await tick();

  window.document.getElementById('paste').value =
    '5|2024-01-05|Excellent battery life and comfortable to wear for daily use.|true\n' +
    '4|2024-02-10|Comfortable and the sound is good for the price.|true\n' +
    '5|2024-03-15|Fast charging and a solid build quality.|true\n' +
    '3|2024-04-20|The fit is a little tight but still usable.|true\n' +
    '4|2024-05-25|Good value overall, would buy it again next time.|true';

  window.document.getElementById('analyze-paste').click();
  assert.ok(await waitFor(() => !window.document.getElementById('result').hidden));
  assert.equal(window.document.getElementById('score').textContent, '100');
});

test('no structured reviews opens paste mode and explains', async () => {
  const { window } = setup(null);
  await tick();

  window.document.getElementById('analyze').click();
  assert.ok(await waitFor(() => window.document.getElementById('page-status').textContent.includes('No structured reviews')));
  assert.equal(window.document.getElementById('paste-details').open, true);
});

test('an obvious burst gets a low score and flag pills', async () => {
  const bad = [
    { rating: 5, date: '2024-01-01', text: 'Great product', verified: false },
    { rating: 5, date: '2024-01-01', text: 'Great product now', verified: false },
    { rating: 5, date: '2024-01-01', text: 'Nice one', verified: false },
    { rating: 5, date: '2024-01-01', text: 'Good', verified: false },
    { rating: 5, date: '2024-01-01', text: 'Works', verified: false },
    { rating: 5, date: '2024-01-01', text: 'Best ever', verified: false }
  ];
  const { window } = setup({ reviews: bad });
  await tick();

  window.document.getElementById('analyze').click();
  assert.ok(await waitFor(() => window.document.getElementById('score').textContent === '27'));

  assert.equal(window.document.getElementById('label').textContent, 'Low trust');
  assert.ok(window.document.querySelectorAll('#flags .pill').length >= 5);
  assert.equal(window.document.querySelectorAll('#breakdown li').length, 5);
});
