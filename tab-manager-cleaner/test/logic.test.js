const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('normalizeUrl strips hash and trailing slash and lowercases host', () => {
  assert.equal(L.normalizeUrl('https://Example.com/a/?b=1#section'), 'https://example.com/a?b=1');
  assert.equal(L.normalizeUrl('https://example.com'), 'https://example.com/');
  assert.equal(L.normalizeUrl('not a url'), 'not a url');
});

test('domainOf strips www and returns unknown for invalid urls', () => {
  assert.equal(L.domainOf('https://www.Example.com/a'), 'example.com');
  assert.equal(L.domainOf('not a url'), 'unknown');
});

test('duplicateIds keeps the first tab per normalized url', () => {
  const tabs = [
    { id: 1, url: 'https://x.com/a' },
    { id: 2, url: 'https://x.com/a/' },
    { id: 3, url: 'https://x.com/b' },
    { id: 4, url: 'https://y.com/a' }
  ];

  assert.deepEqual(Array.from(L.duplicateIds(tabs)), [2]);
});

test('idsToClose supports duplicates, others, right and query', () => {
  const tabs = [
    { id: 1, title: 'Alpha', url: 'https://a.com/1' },
    { id: 2, title: 'Beta', url: 'https://a.com/2' },
    { id: 3, title: 'News daily', url: 'https://news.com/' },
    { id: 4, title: 'Gamma', url: 'https://a.com/4' }
  ];

  assert.deepEqual(L.idsToClose(tabs, { mode: 'duplicates' }), []);
  assert.deepEqual(L.idsToClose(tabs, { mode: 'others', activeId: 2 }), [1, 3, 4]);
  assert.deepEqual(L.idsToClose(tabs, { mode: 'right', activeId: 2 }), [3, 4]);
  assert.deepEqual(L.idsToClose(tabs, { mode: 'query', query: 'news' }), [3]);
  assert.deepEqual(L.idsToClose(tabs, { mode: 'none' }), []);
  assert.deepEqual(L.idsToClose(tabs, { mode: 'right', activeId: 99 }), []);
});

test('idsToClose closes later duplicates but keeps the first', () => {
  const tabs = [
    { id: 1, url: 'https://x.com/a' },
    { id: 2, url: 'https://x.com/a' },
    { id: 3, url: 'https://x.com/a' }
  ];

  assert.deepEqual(L.idsToClose(tabs, { mode: 'duplicates' }), [2, 3]);
});

test('sortTabs orders by title, url and domain', () => {
  const tabs = [
    { id: 1, title: 'Beta', url: 'https://b.com/' },
    { id: 2, title: 'Alpha', url: 'https://c.com/' },
    { id: 3, title: 'Gamma', url: 'https://a.com/' }
  ];

  assert.deepEqual(L.sortTabs(tabs, 'title').map((tab) => tab.id), [2, 1, 3]);
  assert.deepEqual(L.sortTabs(tabs, 'url').map((tab) => tab.id), [3, 1, 2]);
  assert.deepEqual(L.sortTabs(tabs, 'domain').map((tab) => tab.id), [3, 1, 2]);
});

test('summarizeTabs counts tabs, domains and duplicates', () => {
  const summary = L.summarizeTabs([
    { id: 1, url: 'https://a.com/1' },
    { id: 2, url: 'https://a.com/2' },
    { id: 3, url: 'https://b.com/' }
  ]);

  assert.equal(summary.total, 3);
  assert.equal(summary.domains['a.com'], 2);
  assert.equal(summary.domains['b.com'], 1);
  assert.equal(summary.duplicates, 0);
});

test('clipUrl truncates long urls with an ellipsis', () => {
  const short = 'https://a.com/x';
  assert.equal(L.clipUrl(short, 40), short);

  const long = 'https://a.com/' + 'x'.repeat(100);
  const clipped = L.clipUrl(long, 40);
  assert.equal(clipped.length, 40);
  assert.ok(clipped.endsWith('\u2026'));
});
