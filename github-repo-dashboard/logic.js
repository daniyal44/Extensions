// Pure helpers for GitHub repo normalization and dashboard formatting.
(function (root) {
  'use strict';

  function normalizeRepo(data, query) {
    if (!data || typeof data !== 'object') return null;
    return {
      id: data.id != null ? data.id : String(query || data.full_name || 'unknown'),
      query: query || data.full_name || '',
      name: data.full_name || data.name || query || 'unknown',
      description: data.description || '',
      stars: data.stargazers_count || 0,
      forks: data.forks_count || 0,
      openIssues: data.open_issues_count || 0,
      language: data.language || '',
      updatedAt: data.updated_at || '',
      url: data.html_url || '',
      demo: !!data.demo
    };
  }

  function formatCount(value) {
    const n = Number(value) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(/\\.0$/, '') + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\\.0$/, '') + 'k';
    return String(n);
  }

  function timeAgo(iso, now) {
    const then = Date.parse(iso);
    if (!then) return 'unknown';
    const minutes = Math.floor((now - then) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return minutes + 'm ago';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + 'h ago';
    const days = Math.floor(hours / 24);
    if (days < 30) return days + 'd ago';
    return Math.floor(days / 30) + 'mo ago';
  }

  function staleness(iso, now) {
    const then = Date.parse(iso);
    if (!then) return { label: 'Unknown', level: 'unknown' };
    const days = (now - then) / 86400000;
    if (days <= 1) return { label: 'Fresh', level: 'fresh' };
    if (days <= 7) return { label: 'Recent', level: 'recent' };
    if (days <= 30) return { label: 'Aging', level: 'aging' };
    return { label: 'Stale', level: 'stale' };
  }

  function sortRepos(repos, sort) {
    const list = (repos || []).slice();
    if (sort === 'stars') list.sort((a, b) => b.stars - a.stars);
    else if (sort === 'updated') list.sort((a, b) => Date.parse(b.updatedAt || 0) - Date.parse(a.updatedAt || 0));
    else if (sort === 'issues') list.sort((a, b) => b.openIssues - a.openIssues);
    else list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }

  function filterRepos(repos, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return (repos || []).slice();
    return (repos || []).filter((repo) =>
      [repo.name, repo.description, repo.language].join(' ').toLowerCase().includes(q)
    );
  }

  function summarize(repos) {
    const list = repos || [];
    return {
      count: list.length,
      stars: list.reduce((sum, repo) => sum + (repo.stars || 0), 0),
      issues: list.reduce((sum, repo) => sum + (repo.openIssues || 0), 0)
    };
  }

  const DEMO_REPOS = [
    {
      id: 'demo-1',
      query: 'demo/demo-one',
      name: 'demo/demo-one',
      description: 'A demo repository shown when no GitHub token is configured.',
      stars: 128,
      forks: 14,
      openIssues: 3,
      language: 'JavaScript',
      updatedAt: '2025-06-01T00:00:00Z',
      url: 'https://github.com/demo/demo-one',
      demo: true
    },
    {
      id: 'demo-2',
      query: 'demo/demo-two',
      name: 'demo/demo-two',
      description: 'Second demo repository for the dashboard.',
      stars: 42,
      forks: 5,
      openIssues: 0,
      language: 'Python',
      updatedAt: '2024-11-15T00:00:00Z',
      url: 'https://github.com/demo/demo-two',
      demo: true
    },
    {
      id: 'demo-3',
      query: 'demo/demo-three',
      name: 'demo/demo-three',
      description: 'Third demo repository with a large star count.',
      stars: 1540,
      forks: 88,
      openIssues: 12,
      language: 'Go',
      updatedAt: '2023-02-20T00:00:00Z',
      url: 'https://github.com/demo/demo-three',
      demo: true
    }
  ];

  function demoRepos() {
    return DEMO_REPOS.map((repo) => Object.assign({}, repo));
  }

  const api = {
    DEMO_REPOS: DEMO_REPOS,
    normalizeRepo: normalizeRepo,
    formatCount: formatCount,
    timeAgo: timeAgo,
    staleness: staleness,
    sortRepos: sortRepos,
    filterRepos: filterRepos,
    summarize: summarize,
    demoRepos: demoRepos
  };

  root.GitHubDashLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
