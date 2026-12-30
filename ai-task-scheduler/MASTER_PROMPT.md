# MASTER_PROMPT: AI To-Do Scheduler

**Extension Name:** SmartSchedule – AI Task Planner

## Requirements
- Scan or import a user's to-do list (local `chrome.storage.local` or a connected service like Google Tasks via API).
- On demand, generate a daily schedule: assign time blocks to each task based on urgency and estimated duration.
- Display the schedule in a calendar-like interface or new-tab dashboard (time slots with tasks).
- Allow the user to adjust task order or duration manually; the AI then re-optimises the remaining schedule.
- Optional focus timer (e.g. 25-minute Pomodoro) linked to each task.
- Store the user's working hours (start/end) and break preferences for scheduling logic.

## User Stories
- As a user, I can add/edit tasks (title, duration estimate, deadline).
- As a user, I can click "Generate Schedule" to auto-fill a calendar with today's tasks.
- As a user, I can drag tasks to different slots, triggering a reflow of other tasks.
- As a user, I receive a reminder when it is time for the next scheduled task.

## UX & UI
- Use a popup or options page with a task list and a "Generate" button.
- Schedule view: a grid of time blocks (like Google Calendar) showing tasks by name and duration.
- Color-code tasks by project or priority.
- Allow toggling between list view and calendar view.

## Architecture
- **Manifest V3:** action icon (opens the quick scheduler popup) and a background service worker.
- **Content script:** not needed on regular sites (scheduling UI lives in the extension popup or new tab).
- **Service worker:** handles AI scheduling logic and storage; may call an external AI (GPT) via `fetch` (host permission for the LLM API domain).
- **Permissions:** `"storage"`, `"alarms"`, `"activeTab"` (if injecting on a new-tab page), and `"notifications"`.

## Data Model
```js
{
  tasks: {
    "<id>": { title, estDurationMinutes, deadlineTimestamp, projectTag },
    ...
  },
  schedule: [
    { taskId, startTime, endTime }
  ],
  settings: {
    workStartHour, workEndHour, breakMinutes
  }
}
```

## AI Prompt
Formulate a prompt to an LLM like: "Given these tasks with durations and deadlines, allocate them into today's timetable starting at 9 AM with 10-minute breaks. Output a JSON schedule with start/end times."

## Error States
- If no tasks are entered, disable "Generate".
- If the schedule overflows work hours, mark tasks that cannot be scheduled.

## Privacy/Security
- Schedule data stays local.
- If using GPT, send minimal info (task list only).

## Accessibility
- Ensure calendar cells have an `aria-label` with task name and time.
- Support keyboard drag-and-drop or up/down arrows for reordering in list mode.

## Tests
- Unit test the scheduling algorithm with sample tasks.
- Verify the user can move a task and others adjust.
- Test the edge case: too many tasks for the day (signal overflow).

## Done
- Proper MV3 manifest, working UI, tests passed, detailed README.
