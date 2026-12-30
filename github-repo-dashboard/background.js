importScripts('logic.js');

const L = globalThis.GitHubDashLogic;
const KEY = 'ghdash';
const API = 'https://api.github.com/repos/';

async function fetchRepo(query, token) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = 'Bearer ' + token;

  const response = await fetch(API + query, { headers: headers });
  if (!response.ok) return { ok: false, error: 'HTTP ' + response.status + ' for ' + query };

  const data = await response.json();
  const repo = L.normalizeRepo(data, query);
  if (!repo) return { ok: false, error: 'Unexpected response for ' + query };
  return { ok: true, repo: repo };
}

async function getRepos(message) {
  const queries = (message.queries || []).map((query) => String(query).trim()).filter(Boolean);
  if (!queries.length) return { ok: false, error: 'Add at least one owner/repo.' };

  const token = String(message.token || '').trim();
  if (!token) {
    return { ok: true, repos: L.demoRepos(), source: 'demo', errors: [] };
  }

  const repos = [];
  const errors = [];

  for (const query of queries) {
    const result = await fetchRepo(query, token);
    if (result.ok) repos.push(result.repo);
    else errors.push(result.error);
  }

  return { ok: true, repos: repos, source: 'github', errors: errors };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'get-repos') {
    getRepos(message)
      .then((result) => sendResponse(result))
      .catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});
