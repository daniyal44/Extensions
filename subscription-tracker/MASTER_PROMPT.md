# MASTER_PROMPT: Subscription Tracker

**Extension Name:** SubTrack – Recurring Payments Manager

## Requirements
- Allow the user to manually add a recurring charge: name, amount, interval (weekly, monthly) and next due date.
- Store these in `chrome.storage` with unique IDs.
- Show a dashboard (popup or options page) listing upcoming payments.
- Create Chrome alarms to notify the user (via notification) on the due date (or the day before).
- Optionally provide a way to import transactions from known subscription services via API or CSV (out of scope for MVP).

## User Stories
- As a user, I click "Add Subscription" and fill in the details.
- As a user, I receive a reminder on the day a payment is due.

## UX
- The popup shows a table: Subscription Name | Amount | Next Due | Interval | [Edit] [Delete].
- A button "Add Subscription" in the popup opens a form.

## Architecture
- **Manifest V3:** browser action popup or options page for the UI, service worker for alarms.
- **Service worker:** on extension startup, create alarms for each subscription (Chrome alarms with the proper time). On alarm, trigger `chrome.notifications.create`.
- **Permissions:** `"storage"`, `"alarms"`, `"notifications"`.

## Data Model
```js
{
  subs: {
    "<id>": { name, amount, intervalDays, nextDue: timestamp }
  }
}
```

## Error Handling
- Prevent adding a subscription with an invalid date or interval.
- Handle the user dismissing notifications (do nothing or snooze).

## Accessibility
- Form inputs labelled for screen readers (e.g. `<label for="name">Name</label>`).

## Tests
- Add a subscription with a 1-minute interval for testing; verify the popup displays it and the notification fires.

## Done
- Recurring charges are saved and timely reminders appear; the UI is clear.
