# SmartSchedule - Daily Task Planner (Demo)

Chrome extension (Manifest V3) that turns a to-do list into a time-blocked day plan.
Tasks get an estimate (minutes), a priority and an optional due time. The popup shows
the task list, the day window (start/end/break length), and a generated schedule with
time blocks. A background service worker arms one alarm per focus block and sends a
notification when the block starts.

**This is demo mode:** scheduling is a local greedy engine (no AI, no API key). The AI
re-plan step from the master prompt is intentionally not wired up yet.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #2). Implementation follows the
MVP: manual tasks, local scheduling, notifications. Google Tasks import and the
new-tab dashboard are not implemented yet.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open SmartSchedule from the toolbar, add tasks, press **Generate schedule**.

## Use

- Add a task with a title, estimate, priority and optional due date/time.
- Edit the day window (from/to) and break length; the current schedule is cleared so
  you can regenerate.
- **Generate schedule** builds blocks: tasks are ordered by due time, then priority,
  then creation order. A break is inserted between tasks (not before the first one).
  Tasks that do not fit before the end time are listed under "Not fitted".
- When a focus block starts, you get a notification. Alarms are re-armed when the
  schedule changes, on startup, and every 12 hours as a safety net.

## Files

- `manifest.json` - MV3 manifest (`storage`, `alarms`, `notifications`)
- `logic.js` - pure helpers: validation, time handling, greedy scheduler
- `popup.html` / `popup.css` / `popup.js` - popup UI
- `background.js` - alarms and notifications
- `test/logic.test.js` - unit tests for the scheduler
- `test/popup.test.js` - jsdom tests for the popup (add, generate, overflow, restore, delete)
- `test/background.test.js` - tests for alarm arming and notifications
- `package.json` / `.gitignore` - test script and jsdom dev dependency
- `MASTER_PROMPT.md` - original build specification

## Data model

```js
{
  tasks: [{ id, title, estimateMinutes, deadline (epoch ms or null), priority (1-3), createdAt }],
  settings: { workStart: "09:00", workEnd: "17:00", breakMinutes: 10 },
  schedule: {
    generatedAt: epoch ms,
    blocks: [{ kind: "task" | "break", taskId, title, start, end, priority?, deadline? }],
    unscheduled: [task],
    warnings: [string]
  }
}
```

Stored under the `smartschedule` key in `chrome.storage.local`.

## Scheduling rules (demo engine)

- Order: earliest deadline first (no deadline = last), then higher priority, then older task.
- Work window from settings; breaks of `breakMinutes` are inserted between tasks.
- A task that would end after the work end time is reported as not fitted (the cursor
  does not advance, so shorter tasks can still fit).
- A task that ends after its due time produces a warning but is still scheduled.

## Permissions

- `storage` - tasks, settings and last schedule.
- `alarms` - one alarm per focus block plus a periodic re-arm alarm.
- `notifications` - "focus block started" notification.

No network access, no account, no analytics. Nothing leaves the device.

## Tests

```sh
npm install
npm test
```

22 tests: scheduler logic (ordering, breaks, overflow, deadlines, invalid windows),
popup behavior with jsdom and a fake `chrome.storage` (add, generate, overflow, restore
after reload, delete), and service worker alarms/arming/notification behavior with a
fake `chrome.alarms` and `chrome.notifications`.

## Limits and next steps

- Demo engine only; no AI re-planning, no natural-language task entry.
- No Google Tasks/CSV import, no recurring tasks, no drag-and-drop rescheduling.
- Alarms notify when a block starts; there is no "block finished" notification.
- The AI upgrade path: replace `scheduleDay()` output with a provider call (task
  metadata only: title, estimate, deadline, priority), keep the same block shape, and
  ask the user for an API key when they enable it.
