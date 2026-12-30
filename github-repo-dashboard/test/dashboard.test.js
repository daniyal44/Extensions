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

async function waitFor(fn, timeout = 1000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (fn()) return true;
    await tick();
  }
  return false;
}

function setup(reply) {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'chrome-extension://test/dashboard.html' });
  const { window } = dom;

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'ghdash' ? { ghdash: {} } : {}),
        set: () => Promise.resolve()
      }
    },
    runtime: {
      sendMessage: () => Promise.resolve(reply)
    }
  };

  window.eval(logicSrc);
  window.eval(dashboardSrc);
  return window;
}

test('dashboard renders repo cards with stats and staleness badge', async () => {
  const window = setup({
    ok: true,
    source: 'github',
    errors: [],
    repos: [
      {
        id: 1,
        name: 'cli/cli',
        description: 'GitHub CLI',
        stars: 1234,
        forks: 10,
        openIssues: 3,
        language: 'Rust',
        updatedAt: new Date(Date.now() - 60000).toISOString(),
        url: 'https://github.com/cli/cli'
      },
      {
        id: 2,
        name: 'facebook/react',
        description: 'A UI library',
        stars: 5000,
        forks: 900,
        openIssues: 100,
        language: 'JavaScript',
        updatedAt: new Date(Date.now() - 10 * 86400000).toISOString(),
        url: 'https://github.com/facebook/react'
      }
    ]
  });

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 2));

  const sort = window.document.getElementById('sort');
  sort.value = 'name';
  sort.dispatchEvent(new window.Event('change', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 2));
  assert.ok(await waitFor(() => window.document.querySelector('#list .card').textContent.includes('cli/cli')));
  const cards = window.document.querySelectorAll('#list .card');
  assert.ok(cards[0].textContent.includes('cli/cli'));
  assert.ok(cards[0].textContent.includes('1.2k'));
  assert.ok(cards[0].textContent.includes('Fresh'));
  assert.ok(window.document.getElementById('summary').textContent.includes('2 repos'));
  assert.ok(window.document.getElementById('source').textContent.includes('GitHub'));
});

test('filter hides non-matching cards', async () => {
  const window = setup({
    ok: true,
    source: 'github',
    errors: [],
    repos: [
      { name: 'cli/cli', description: 'CLI', stars: 1, forks: 0, openIssues: 0, language: 'Rust', updatedAt: new Date().toISOString(), url: 'https://github.com/cli/cli' },
      { name: 'facebook/react', description: 'UI library', stars: 2, forks: 0, openIssues: 0, language: 'JavaScript', updatedAt: new Date().toISOString(), url: 'https://github.com/facebook/react' }
    ]
  });

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 2));
  const filter = window.document.getElementById('filter');
  filter.value = 'react';
  filter.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#list .card').length === 1));
  assert.ok(window.document.querySelector('#list .card').textContent.includes('facebook/react'));
});

test('demo source shows the demo notice', async () => {
  const window = setup({ ok: true, source: 'demo', errors: [], repos: [{ name: 'demo/demo-one', description: 'D', stars: 1, forks: 0, openIssues: 0, language: 'JS', updatedAt: new Date().toISOString(), url: 'https://github.com/demo/demo-one' }] });
  await tick();

  assert.ok(await waitFor(() => window.document.getElementById('status').textContent.includes('Demo data')));
  assert.ok(window.document.getElementById('source').textContent.includes('Demo data'));
});
