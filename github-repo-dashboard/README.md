# RepoDash - GitHub Repo Dashboard

Chrome extension (Manifest V3) with a full dashboard page (also available as the
new tab) for tracking GitHub repositories: stars, forks, open issues, language,
last update and a freshness badge.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #14).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the RepoDash toolbar icon (or open the dashboard page).
5. Add repositories (one `owner/repo` per line), optionally save a GitHub token,
   and click **Load repos**.

## Modes

- **Demo mode (no token):** returns three built-in demo repos so the dashboard
  works offline/instantly. The source badge and status say "Demo data".
- **GitHub mode (token):** calls `https://api.github.com/repos/<owner/repo>` for
  each line. Without a token GitHub still allows unauthenticated requests (lower
  rate limit), but this build uses demo data until a token is saved; save an
  optional token to raise rate limits and access private repos you can see.

## Features

- Cards with description, star/fork/issue counts, language, updated time and a
  freshness badge: Fresh (<=1d), Recent (<=7d), Aging (<=30d), Stale (>30d).
- Filter by name/description/language and sort by stars, recently updated, open
  issues or name.
- Summary line with repo count, total stars and total open issues.
- Failed requests (e.g. 404) are listed in the status instead of failing the
  whole batch; successful repos still render.

## Data and permissions

Settings (queries, token, sort) live in `chrome.storage.local` under `ghdash`.
Requests go through the service worker (`background.js`) which calls the GitHub
API and normalizes each repo. No analytics and no other network calls.

## Tests

```sh
npm install
npm test
```

14 tests: repo normalization/defaults, number scaling, relative times and
staleness buckets, sorting (all four modes), filtering (name/description/language,
case-insensitive, empty), totals, demo repo shape, background token fetch
(URL/header/normalization), partial failure (404 keeps the good repo), and demo
fallback without fetching; plus dashboard rendering, filter behavior and the demo
notice.

## Limits and next steps

- GitHub API rate limits apply (60/hour unauthenticated, 5000/hour with a token);
  there is no caching layer yet, so each Load hits the API again.
- Only repo metadata is shown: no commits, branches, contributors, actions runs,
  or org/enterprise search.
- Private repos need a token with the right scopes; the token is stored locally.
- Upgrade path: cached responses with TTL, GitHub search queries (`topic:...`,
  sort=stars), release/version info, and a compact table view.
