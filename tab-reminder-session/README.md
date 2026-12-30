# TabKeeper - Idle Tabs and Sessions

Chrome extension (Manifest V3) that watches tabs, reminds you when tabs have been idle
for a while, and lets you close, bookmark or snooze them from the popup. It can also
save the current window as a named session and reopen it later.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #5). No AI, no account, local
only.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open TabKeeper from the toolbar. The badge shows the number of idle tabs.

## Use

- Settings: idle threshold (default 60 minutes), check interval (default 5 minutes),
  snooze length, and on/off. The background worker re-arms its alarm on save.
- Idle tabs are listed with age and site; actions are Close, Bookmark and Snooze.
  Snoozed tabs are ignored until the snooze expires.
- Sessions: type a name and click **Save window** to store the current tabs (urls
  de-duplicated). **Open** reopens them, **Delete** removes the session.
- Badge shows the idle count; a notification appears when idle tabs are detected.

## Data model

```js
{
  tabs: { "tabId": { url, title, windowId, lastActive } },
  settings: { enabled, idleMinutes, checkMinutes, snoozeMinutes, notify },
  snoozed: { "tabId": untilTimestamp },
  sessions: [{ id, name, createdAt, tabs: [{ url, title }] }],
  lastIdle: { ids: [], checkedAt }
}
```

Stored under the `tabkeeper` key in `chrome.storage.local`.

## How it works

- The service worker records tabs on create/update/activation and drops them on close.
  `syncTabs` adds missing tabs without resetting the age of tabs it already knows.
- A periodic alarm runs the idle check; the result updates the badge, a notification,
  and `lastIdle` for the popup.
- The popup computes the idle list from stored timestamps (so snooze and thresholds
  are consistent with the worker) and sends messages to save settings or refresh.

## Permissions

- `tabs` - read tab urls/titles and open/close tabs.
- `storage` - tab records, settings, sessions.
- `notifications` - idle reminder.
- `bookmarks` - bookmark a tab from the popup.

No network, no account, no analytics. No page content is read (only urls/titles).

## Tests

```sh
npm install
npm test
```

14 tests: settings/idle/session helpers (clamping, snooze exclusion, age formatting,
dedupe), popup behavior (idle list, close, bookmark, snooze, save/open/delete session)
and service worker behavior (recording tabs, idle refresh + notification, snooze exclusion).

## Limits and next steps

- Idle is based on last activity of the tab itself, not OS/browser-wide activity.
- Sessions store urls/titles, not scroll position or form state; opening is sequential.
- No auto-close of idle tabs (only explicit close), no session import/export.
- Upgrade path: "close idle tabs" with confirmation, session restore in a new window,
  and a "focus mode" that hides idle tabs from the tab strip.
