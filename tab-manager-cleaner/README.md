# TabSweep - Tab Manager & Cleaner

Chrome extension (Manifest V3) with a dashboard to list all tabs, search/filter
them, sort by title/URL/domain, and close tabs in controlled batches:
duplicates, everything except the active tab, everything to the right of the
active tab, or the current filter. Local, no API key.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #19).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the TabSweep toolbar icon to open the dashboard.

## Features

- Table of tabs: title (active tab tagged), truncated URL + domain badge, per-row
  Close button.
- Filter by title/URL and sort by title, URL or domain; the summary shows total
  tabs, distinct domains and duplicate count.
- **Close duplicates**: keeps the first tab per normalized URL and closes later
  ones (hash and trailing slash ignored, host lowercased).
- **Close others (keep active)**: closes every tab except the active one.
- **Close right of active**: closes tabs after the active tab in the list order.
- **Close filtered**: closes every row matching the current filter.
- Refresh re-queries tabs; closing reloads the table.

## Data and permissions

- `tabs` - read tab ids, titles, URLs and active state (needed for the list and
  closing), plus remove tabs.
- `storage` is reserved for future settings; no tab data is persisted.

No host permissions, no network, no analytics. Closing tabs is irreversible.

## Tests

```sh
npm install
npm test
```

14 tests: URL normalization (hash/trailing slash/host case), domain extraction,
duplicate detection (keeps first), close plans for duplicates/others/right/query/
none, sorting by three keys, tab summary, URL clipping; background list mapping,
close with removal and empty-id rejection; and dashboard rendering, filtering and
per-row close with reload.

## Limits and next steps

- No tab groups, window management, "close closed tabs" history, or automatic
  tab suspension/aging.
- Duplicates are per URL only (titles/URLs that look similar are not merged).
- No bulk selection checkboxes (actions use all tabs or the filter); no export.
- Upgrade path: selection, tab groups, close-by-age/interval, saving/restoring
  tab profiles, and a "close all in this window" action.
