const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const backgroundSrc = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(fetchImpl) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const { window } = dom;
  const listeners = { message: [] };
  const fetchCalls = [];

  window.fetch = fetchImpl;
  window.importScripts = (file) => window.eval(fs.readFileSync(path.join(EXT, file), 'utf8'));
  window.chrome = {
    runtime: { onMessage: { addListener: (fn) => listeners.message.push(fn) } }
  };

  window.eval(logicSrc);
  window.eval(backgroundSrc);
  return { window, listeners, fetchCalls };
}

function ask(listeners, message) {
  return new Promise((resolve) => {
    listeners.message[0](message, {}, (response) => resolve(response));
  });
}

test('with a token it fetches each repo and normalizes the response', async () => {
  let captured = null;
  const { listeners, fetchCalls } = setup(async (url, init) => {
    captured = { url, init };
    fetchCalls.push(url);
    return {
      ok: true,
      json: async () => ({
        id: 1,
        full_name: 'cli/cli',
        description: 'GitHub CLI',
        stargazers_count: 1000,
        forks_count: 200,
        open_issues_count: 30,
        language: 'Rust',
        updated_at: '2026-01-01T00:00:00Z',
        html_url: 'https://github.com/cli/cli'
      })
    };
  });

  const response = await ask(listeners, { type: 'get-repos', queries: ['cli/cli'], token: 'ghp_test' });
  assert.equal(response.ok, true);
  assert.equal(response.source, 'github');
  assert.equal(response.repos.length, 1);
  assert.equal(response.repos[0].name, 'cli/cli');
  assert.equal(response.repos[0].stars, 1000);
  assert.equal(captured.url, 'https://api.github.com/repos/cli/cli');
  assert.equal(captured.init.headers.Authorization, 'Bearer ghp_test');
  assert.equal(fetchCalls.length, 1);
});

test('a failed repo is reported in errors without failing the batch', async () => {
  const { listeners } = setup(async (url) => {
    if (url.endsWith('missing/repo')) return { ok: false, status: 404 };
    return {
      ok: true,
      json: async () => ({ full_name: 'cli/cli', stargazers_count: 10, html_url: 'https://github.com/cli/cli' })
    };
  });

  const response = await ask(listeners, {
    type: 'get-repos',
    queries: ['cli/cli', 'missing/repo'],
    token: 'ghp_test'
  });

  assert.equal(response.ok, true);
  assert.equal(response.repos.length, 1);
  assert.equal(response.errors.length, 1);
  assert.match(response.errors[0], /HTTP 404/);
});

test('without a token it falls back to demo repos without fetching', async () => {
  let calls = 0;
  const { listeners, fetchCalls } = setup(async () => {
    calls += 1;
    return { ok: true, json: async () => ({}) };
  });

  const response = await ask(listeners, { type: 'get-repos', queries: ['cli/cli'], token: '' });
  assert.equal(response.ok, true);
  assert.equal(response.source, 'demo');
  assert.equal(response.repos.length, 3);
  assert.equal(fetchCalls.length, 0);
  assert.equal(calls, 0);
});
