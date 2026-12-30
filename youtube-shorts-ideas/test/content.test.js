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

function setup(reply) {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {
    runScripts: 'outside-only',
    url: 'https://www.youtube.com/channel/UCabcdefghijklmnopqrstuvwxyz0123'
  });
  const { window } = dom;
  let calls = 0;

  window.chrome = {
    runtime: {
      sendMessage: () => {
        calls += 1;
        return Promise.resolve(typeof reply === 'function' ? reply(calls) : reply);
      }
    }
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return { window, getCalls: () => calls };
}

test('channel page gets a button and a panel with ideas', async () => {
  const ideas = [
    { id: 'idea_1', title: '3 quick ways to cook', hook: 'Fast tips', format: 'List', hashtags: ['#Shorts', '#Cook'], searchUrl: 'https://www.youtube.com/results?search_query=x' },
    { id: 'idea_2', title: 'How to cook in 60 seconds', hook: 'Step by step', format: 'Tutorial', hashtags: ['#Shorts'], searchUrl: 'https://www.youtube.com/results?search_query=y' }
  ];
  const { window } = setup(() => ({ ok: true, ideas: ideas, cached: false, count: ideas.length }));
  await tick();

  const btn = window.document.getElementById('shortidea-btn');
  assert.ok(btn);

  btn.click();
  assert.ok(await waitFor(() => Boolean(window.document.getElementById('shortidea-panel'))));

  assert.ok(await waitFor(() => window.document.querySelectorAll('#si-list > div').length === 2));
  const items = window.document.querySelectorAll('#si-list > div');
  assert.equal(items.length, 2);
  assert.ok(items[0].textContent.includes('3 quick ways to cook'));
  assert.ok(items[0].textContent.includes('#Shorts'));
  assert.ok(items[0].querySelector('a').href.includes('youtube.com/results'));
});

test('refresh asks the background again and updates the list', async () => {
  const first = [
    { id: 'idea_1', title: 'First idea', hook: 'H1', format: 'List', hashtags: ['#Shorts'], searchUrl: 'https://www.youtube.com/results?search_query=a' }
  ];
  const second = [
    { id: 'idea_2', title: 'Second idea', hook: 'H2', format: 'List', hashtags: ['#Shorts'], searchUrl: 'https://www.youtube.com/results?search_query=b' }
  ];
  let call = 0;
  const { window, getCalls } = setup(() => {
    call += 1;
    return { ok: true, ideas: call === 1 ? first : second, cached: false, count: 1 };
  });
  await tick();

  window.document.getElementById('shortidea-btn').click();
  assert.ok(await waitFor(() => window.document.querySelectorAll('#si-list > div').length === 1));

  window.document.getElementById('si-refresh').click();
  assert.ok(await waitFor(() => window.document.querySelectorAll('#si-list > div').length === 1 && window.document.body.textContent.includes('Second idea')));

  assert.equal(getCalls(), 2);
});
