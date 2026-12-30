# MASTER_PROMPT: Break Reminder / Eye Care Notifier

**Extension Name:** RestfulEyes – Screen Break Reminders

## Requirements
- The user sets a break interval (e.g. every 60 minutes) and duration (e.g. 5 minutes).
- The extension runs a timer (via `chrome.alarms` or background JS) when the browser is idle.
- At the interval, trigger a Chrome notification: "Time to take a break!".
- Optionally dim the screen and show a countdown (via a full-screen overlay on the active tab).
- Include an option to "Postpone 5 min".

## User Stories
- As a user, I want an unobtrusive alert to look away from the screen regularly.

## UX
- Settings page with an interval input.
- Notification pops up with a "Take a break" button.

## Architecture
- **Manifest V3:** background for scheduling; no content scripts needed.
- **Service worker:** use `chrome.alarms` with the given interval and `chrome.notifications.create` to alert.
- **Permissions:** `"alarms"`, `"notifications"`, `"storage"`.

## Data Model
Store the user's interval and enabled state in `chrome.storage`.

## Error Handling
- If the user ignores it, send again after a short delay.

## Accessibility
- The notification is focusable and includes text.

## Tests
- Set a 1-minute interval for testing; ensure notifications occur.

## Done
- Regular breaks are prompted as configured; the user can snooze or confirm.
