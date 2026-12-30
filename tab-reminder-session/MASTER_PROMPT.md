# MASTER_PROMPT: Tab Reminder & Session Saver

**Extension Name:** TabKeeper – Idle Tab Alerts & Sessions

## Requirements
- Monitor each open tab's active/inactive time.
- Configurable timeout (e.g. 7 days); after which, show a desktop notification or badge on the icon: "X tabs idle - click to review".
- Provide UI to view all idle tabs (listing URL and idle duration) with options to close/bookmark/snooze them.
- Allow saving the current window as a named "Session" (list of URLs) and reopening it later.
- Sessions persist in `chrome.storage`; allow multiple named sessions.

## User Stories
- As a user, I set "Remind me after 3 days" in settings.
- As a user, I get a Chrome notification listing tab titles to review.

## UX
- Browser action popup shows a list of tabs and their idle time.
- In the popup, each tab has "Close" or "Bookmark" buttons.
- Session management UI: "Save Session" input plus a list of saved sessions to restore.

## Architecture
- **Manifest V3:** no content scripts needed; use a service worker to track tabs.
- **Service worker:** use `chrome.tabs.onActivated`, `onCreated` and `onRemoved` to track active tabs; use `chrome.alarms` to schedule idle checks each day.
- **Permissions:** `"tabs"`, `"storage"`, `"notifications"`.

## Data Model
```js
{
  tabs: {
    "<tabId>": { url, title, lastActive: timestamp }
  },
  sessions: {
    "My Session": [tabURLs...],
    ...
  }
}
```

## Error Handling
- Detect closed tabs and remove them from tracking.
- If bookmarking fails (duplicate), notify the user.

## Accessibility
- Popup list should be keyboard-navigable.

## Tests
- Open a tab, wait, and confirm it appears in the reminder.
- Save a session with two tabs, close the window, then restore the session and see the two tabs reopen.

## Done
- Idle tabs generate reminders as configured, and session save/restore works.
