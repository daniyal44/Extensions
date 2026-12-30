# WebTasker - In-Page Task Overlay

Chrome extension (Manifest V3) that turns any page into a task source: a floating
button opens a small overlay where you can add tasks for the current site, set a
due date, tag them, check them off, edit or delete them. Tasks are stored per site
in `chrome.storage.local`, and a due task triggers a Chrome notification.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #1 in the opportunity list).
This is the working MVP: the optional Trello/Asana sync and the toolbar popup from
the prompt are not implemented yet.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Pin WebTasker. Click the floating "+" button (or the toolbar icon) on any site.

## Use

- Click the floating "+" to open the panel. If text is selected on the page, it is
  pre-filled as the task title.
- Add a due date with `datetime-local` (optional) and tags separated by commas.
- Check a task to mark it done. Use Edit to change the title or date, Delete to remove.
- Tasks are scoped by hostname: visiting another site shows that site's tasks.
- When a task's due time passes, you get a notification. Alarms are re-created when
  the extension starts or after the browser restarts, and overdue tasks are caught up.

## Files

- `manifest.json` - MV3 manifest (`storage`, `notifications`, content script on all URLs)
- `logic.js` - pure helpers (validation, sorting, date formatting, IDs)
- `content.js` - overlay UI (Shadow DOM), storage and messaging
- `background.js` - service worker, alarms, notifications
- `test/logic.test.js` - unit tests for the pure helpers (no dependencies)
- `test/content.test.js` - DOM tests for the overlay with jsdom and a `chrome.storage` stub
- `package.json` - test script and the jsdom dev dependency
- `.gitignore` - ignores node_modules
- `MASTER_PROMPT.md` - original build specification
- `README.md` - this file

## Data model

```js
{
  tasksByDomain: {
    "example.com": [
      { id, title, done, due (epoch ms or null), tags: [], createdAt, updatedAt, notifiedAt? }
    ]
  }
}
```

## Permissions

- `storage` - store tasks and settings locally.
- `notifications` - show the due-date notification.
- `<all_urls>` content host - inject the overlay on pages you browse.

No account, cloud sync or analytics. Nothing leaves the device.

## Tests

```sh
npm install
npm test
```

15 tests: pure helpers (validation, sorting, date formatting, IDs) plus DOM tests
that load the content script in jsdom with a fake `chrome.storage`, add a task through
the real form controls, check persistence, toggle/delete, and re-render after a reload.

## Known limits

- Tasks are per site, not one global list (per the prompt's per-domain design).
- No Trello/Asana sync, no cloud sync, no popup view.
- The overlay runs in the page; pages with strict CSP do not affect it because the
  UI is injected from the extension, but pages that remove DOM nodes may need a reload.
