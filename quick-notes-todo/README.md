# PageNotes - Contextual Notes and Todos

Chrome extension (Manifest V3) with a left sidebar that holds two tabs for the current
site: free-text notes (auto-saved) and a to-do checklist. Everything is scoped by
hostname, so example.com and news.site do not share notes or tasks. The toolbar icon
(or the handle on the left edge) opens and closes the panel.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #4). No AI, no account, no
cloud sync: the MVP is local-first and works offline.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open the extension icon on any page, or use the floating handle on the left edge.

## Use

- **Notes** tab: type and it saves about 0.4 seconds after you stop typing; the status
  line confirms "Saved."
- **To-do** tab: add items with the input or Enter, check them off, delete with the
  × button, and clear all completed items with "Clear completed". The footer shows
  "x of y open".
- Notes and to-dos are per site. The panel restores them when you reopen the page.
- Escape closes the panel; all controls are keyboard accessible with labels.

## Data model

```js
{
  domains: {
    "example.com": {
      notes: "free text",
      todos: [{ id, text, done, createdAt }]
    }
  }
}
```

Stored under the `quicknotes` key in `chrome.storage.local`. Only the current site's
entry is read at a time; writes replace that site's entry.

## Files

- `manifest.json` - MV3 manifest (`storage`, content script on all URLs)
- `logic.js` - pure helpers (validation, add/toggle/remove/clear, counts)
- `content.js` - Shadow DOM sidebar, notes debounce, to-do interactions
- `background.js` - toolbar click sends a toggle message to the active tab
- `test/logic.test.js` - unit tests for the helpers
- `test/content.test.js` - jsdom tests (inject/open/add/toggle/restore/clear/notes save)
- `test/background.test.js` - toolbar toggle message test
- `package.json` / `.gitignore` - test script and jsdom dev dependency
- `MASTER_PROMPT.md` - original build specification

## Permissions

- `storage` - per-site notes and to-dos.
- `<all_urls>` content script - inject the sidebar on pages the user visits.

No network, no account, no analytics. Note text stays on the device.

## Tests

```sh
npm install
npm test
```

11 tests: helpers (validation, limits, toggle/remove/clear, counts), sidebar behavior
(open/close, add/toggle/restore/clear, notes debounce) and the toolbar toggle message.

## Limits and next steps

- No cross-device sync, tags/categories, or export (prompt mentions them as optional).
- Notes are one free-text block per site; no rich text or per-note titles.
- The panel does not auto-open on new tabs; the user must click the handle/icon.
- Upgrade path: optional `chrome.storage.sync` for account users, CSV export, and a
  command to capture a selection into the notes tab.
