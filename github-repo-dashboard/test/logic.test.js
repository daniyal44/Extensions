const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('normalizeRepo maps fields and defaults', () => {
  const repo = L.normalizeRepo({
    id: 7,
    full_name: 'cli/cli',
    description: 'GitHub CLI',
    stargazers_count: 12345,
    forks_count: 4000,
    open_issues_count: 250,
    language: 'Rust',
    updated_at: '2026-01-01T00:00:00Z',
    html_url: 'https://github.com/cli/cli'
  }, 'cli/cli');

  assert.equal(repo.name, 'cli/cli');
  assert.equal(repo.stars, 12345);
  assert.equal(repo.openIssues, 250);
  assert.equal(repo.language, 'Rust');
  assert.equal(repo.id, 7);

  const empty = L.normalizeRepo({}, 'fallback/repo');
  assert.equal(empty.name, 'fallback/repo');
  assert.equal(empty.description, '');
  assert.equal(empty.stars, 0);
  assert.equal(L.normalizeRepo(null, 'x'), null);
});

test('formatCount scales large numbers', () => {
  assert.equal(L.formatCount(0), '0');
  assert.equal(L.formatCount(999), '999');
  assert.equal(L.formatCount(1234), '1.2k');
  assert.equal(L.formatCount(1500000), '1.5M');
});

test('timeAgo uses minutes, hours, days and months', () => {
  const now = Date.parse('2026-01-10T00:00:00Z');
  assert.equal(L.timeAgo('2026-01-10T00:00:00Z', now), 'just now');
  assert.equal(L.timeAgo('2026-01-09T23:30:00Z', now), '30m ago');
  assert.equal(L.timeAgo('2026-01-09T22:00:00Z', now), '2h ago');
  assert.equal(L.timeAgo('2026-01-07T00:00:00Z', now), '3d ago');
  assert.equal(L.timeAgo('2025-11-25T00:00:00Z', now), '1mo ago');
  assert.equal(L.timeAgo('', now), 'unknown');
});

test('staleness buckets by age', () => {
  const now = Date.parse('2026-01-10T00:00:00Z');
  assert.equal(L.staleness('2026-01-09T00:00:00Z', now).label, 'Fresh');
  assert.equal(L.staleness('2026-01-05T00:00:00Z', now).label, 'Recent');
  assert.equal(L.staleness('2025-12-20T00:00:00Z', now).label, 'Aging');
  assert.equal(L.staleness('2025-11-01T00:00:00Z', now).label, 'Stale');
  assert.equal(L.staleness('bad', now).level, 'unknown');
});

test('sortRepos supports stars, updated, issues and name', () => {
  const repos = [
    { name: 'b', stars: 10, openIssues: 1, updatedAt: '2026-01-01T00:00:00Z' },
    { name: 'a', stars: 100, openIssues: 5, updatedAt: '2025-01-01T00:00:00Z' },
    { name: 'c', stars: 50, openIssues: 9, updatedAt: '2026-01-05T00:00:00Z' }
  ];

  assert.deepEqual(L.sortRepos(repos, 'stars').map((r) => r.name), ['a', 'c', 'b']);
  assert.deepEqual(L.sortRepos(repos, 'updated').map((r) => r.name), ['c', 'b', 'a']);
  assert.deepEqual(L.sortRepos(repos, 'issues').map((r) => r.name), ['c', 'a', 'b']);
  assert.deepEqual(L.sortRepos(repos, 'name').map((r) => r.name), ['a', 'b', 'c']);
});

test('filterRepos matches name, description and language case-insensitively', () => {
  const repos = [
    { name: 'cli/cli', description: 'GitHub CLI', language: 'Rust' },
    { name: 'facebook/react', description: 'A UI library', language: 'JavaScript' }
  ];

  assert.equal(L.filterRepos(repos, 'react').length, 1);
  assert.equal(L.filterRepos(repos, 'rust').length, 1);
  assert.equal(L.filterRepos(repos, 'library').length, 1);
  assert.equal(L.filterRepos(repos, 'zzz').length, 0);
  assert.equal(L.filterRepos(repos, '').length, 2);
});

test('summarize totals stars and issues', () => {
  const totals = L.summarize([
    { stars: 100, openIssues: 2 },
    { stars: 50, openIssues: 3 }
  ]);
  assert.equal(totals.count, 2);
  assert.equal(totals.stars, 150);
  assert.equal(totals.issues, 5);
  assert.deepEqual(L.summarize([]), { count: 0, stars: 0, issues: 0 });
});

test('demoRepos returns complete unique repos', () => {
  const repos = L.demoRepos();
  assert.equal(repos.length, 3);
  for (const repo of repos) {
    assert.ok(repo.name);
    assert.ok(repo.url.startsWith('https://github.com/'));
    assert.equal(repo.demo, true);
  }
  assert.equal(new Set(repos.map((repo) => repo.name)).size, 3);
});
