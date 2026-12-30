// RepoDash dashboard: settings, load, filter/sort and rendering.
(async function () {
  'use strict';

  const L = window.GitHubDashLogic;
  const KEY = 'ghdash';
  const DEFAULT_QUERIES = 'cli/cli\nfacebook/react';

  const els = {
    queries: document.getElementById('queries'),
    token: document.getElementById('token'),
    saveToken: document.getElementById('save-token'),
    load: document.getElementById('load'),
    status: document.getElementById('status'),
    source: document.getElementById('source'),
    list: document.getElementById('list'),
    filter: document.getElementById('filter'),
    sort: document.getElementById('sort'),
    summary: document.getElementById('summary')
  };

  const state = { queries: DEFAULT_QUERIES, token: '', sort: 'stars' };
  const last = { repos: [], source: 'demo', errors: [] };

  async function loadState() {
    const data = await chrome.storage.local.get(KEY);
    const saved = data[KEY] || {};
    state.queries = saved.queries || DEFAULT_QUERIES;
    state.token = saved.token || '';
    state.sort = saved.sort || 'stars';
  }

  async function saveState() {
    await chrome.storage.local.set({ [KEY]: { queries: state.queries, token: state.token, sort: state.sort } });
  }

  function buildCard(repo) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.name = repo.name;

    const head = document.createElement('div');
    head.className = 'head';

    const link = document.createElement('a');
    link.className = 'repo';
    link.href = repo.url || ('https://github.com/' + repo.name);
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = repo.name;
    head.append(link);

    const info = L.staleness(repo.updatedAt, Date.now());
    const badge = document.createElement('span');
    badge.className = 'badge ' + info.level;
    badge.textContent = info.label;
    head.append(badge);

    const description = document.createElement('p');
    description.className = 'desc';
    description.textContent = repo.description || 'No description';

    const stats = document.createElement('p');
    stats.className = 'stats';
    stats.textContent = '\u2605 ' + L.formatCount(repo.stars) +
      '  \u2295 ' + L.formatCount(repo.forks) +
      '  \u26A0 ' + L.formatCount(repo.openIssues) +
      (repo.language ? '  ·  ' + repo.language : '');

    const footer = document.createElement('div');
    footer.className = 'footer';

    const updated = document.createElement('span');
    updated.textContent = 'Updated ' + L.timeAgo(repo.updatedAt, Date.now());
    footer.append(updated);

    if (repo.demo) {
      const demo = document.createElement('span');
      demo.textContent = 'demo';
      footer.append(demo);
    }

    card.append(head, description, stats, footer);
    return card;
  }

  function render() {
    const repos = L.sortRepos(L.filterRepos(last.repos, els.filter.value), state.sort);
    els.list.textContent = '';

    if (!repos.length) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = last.repos.length ? 'No repos match the filter.' : 'No repos loaded yet.';
      els.list.append(empty);
    } else {
      for (const repo of repos) els.list.append(buildCard(repo));
    }

    const totals = L.summarize(repos);
    els.summary.textContent = repos.length + (repos.length === 1 ? ' repo' : ' repos') +
      '  \u00b7  \u2605 ' + L.formatCount(totals.stars) +
      '  \u00b7  \u26A0 ' + totals.issues + ' open issues';

    els.source.textContent = last.source === 'demo' ? 'Demo data (no token)' : 'GitHub';
  }

  async function load() {
    els.status.textContent = 'Loading...';
    const queries = state.queries.split('\n').map((query) => query.trim()).filter(Boolean);

    let result;
    try {
      result = await chrome.runtime.sendMessage({ type: 'get-repos', queries: queries, token: state.token });
    } catch (err) {
      els.status.textContent = 'Request failed.';
      return;
    }

    if (!result || !result.ok) {
      els.status.textContent = (result && result.error) || 'Request failed.';
      return;
    }

    last.repos = result.repos || [];
    last.source = result.source || 'demo';
    last.errors = result.errors || [];

    els.status.textContent = last.errors.length
      ? last.errors.join('  \u00b7  ')
      : (last.source === 'demo'
        ? 'Demo data: add a GitHub token to fetch live repositories.'
        : 'Loaded from GitHub.');
    render();
  }

  els.saveToken.addEventListener('click', async () => {
    state.token = els.token.value.trim();
    await saveState();
    els.status.textContent = state.token ? 'Token saved.' : 'Token cleared.';
  });

  els.load.addEventListener('click', async () => {
    state.queries = els.queries.value;
    await saveState();
    await load();
  });

  els.filter.addEventListener('input', render);

  els.sort.addEventListener('change', async () => {
    state.sort = els.sort.value;
    await saveState();
    render();
  });

  await loadState();
  els.queries.value = state.queries;
  els.token.value = state.token;
  els.sort.value = state.sort;
  await load();
})();
