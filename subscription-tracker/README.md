# SubTrack - Recurring Payment Tracker

Chrome extension (Manifest V3) for tracking subscriptions and recurring charges:
add a name, amount, interval and next due date, get a Chrome notification before
each due date, and advance the due date when you pay.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #10). Local only, no account.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open SubTrack from the toolbar, add a subscription (e.g. Netflix, 9.99 USD,
   monthly, next due date), then **Mark paid** when it renews.

## Use

- Form: name, amount, currency, interval (weekly/monthly/yearly), remind days
  before due, next due date/time, optional note. Empty/invalid input shows an
  inline error and adds nothing.
- Upcoming list sorted by due date with amount, interval, formatted due date and
  a label (Due today / Due tomorrow / In N days / Overdue by Nd).
- **Mark paid** advances the due date by one interval (month-end clamping:
  Jan 31 -> Feb 28/29; Feb 29 yearly -> Feb 28 in non-leap years).
- **Edit** loads the subscription into the form; **Delete** removes it.
- After any change the background re-arms reminder alarms.

## Reminders

One alarm per subscription fires at `nextDue - remindDaysBefore`. If that moment
has already passed, the alarm is set one minute ahead. The notification includes
the name and amount. Alarms are cleared and recreated on every reschedule, so
deleted/edited subscriptions no longer notify.

## Data model

```js
{
  subs: {
    "<id>": {
      id, name, amount, currency, interval: 'weekly'|'monthly'|'yearly',
      nextDue, remindDaysBefore, note, createdAt, updatedAt
    }
  },
  settings: { defaultRemindDays, currency }
}
```

Stored under the `subtrack` key in `chrome.storage.local`.

## Permissions

- `storage` - subscriptions.
- `alarms` - per-subscription reminder alarms.
- `notifications` - due-date reminders.

No network, no analytics, no account. No bank/card integration.

## Tests

```sh
npm install
npm test
```

14 tests: interval normalization, advanceDue (weekly, month-end clamping in leap
and non-leap years, Feb 29 yearly), input validation, add/update/remove (ids,
timestamps, immutability of the previous copy), sorting/days-until/reminder
timestamps, popup add/invalid/edit/delete/mark-paid, and service worker alarm
creation per subscription plus the due notification.

## Limits and next steps

- No CSV/email/bank import (out of scope for MVP per the prompt), no auto-detection
  of payments, and no repeat reminder if you ignore a due date until you mark paid
  or edit it.
- No currency conversion; amounts are stored in the currency you enter.
- Upgrade path: CSV import/export, multiple reminders (e.g. 3 and 1 days), a
  dashboard with monthly spend totals, and "snooze reminder".
