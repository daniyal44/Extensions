# MASTER_PROMPT: Habit Tracker Extension

**Extension Name:** HabitHive – Build Good Habits

## Requirements
- Allow the user to define multiple daily/weekly habits (name, target frequency, e.g. "5 push-ups daily").
- On a new tab or at set times, ask the user (via notification or popup) "Did you [habit name] today?" with Yes/No.
- Track completion streaks and show them in a popup (e.g. "Habit: 7/7 days this week!").
- Provide an optional dashboard with progress charts (using Canvas or Chart.js).
- Store data in `chrome.storage`.

## User Stories
- As a user, I want to check off habits each day without needing a separate app.

## UX
- Options page to add/edit habits.
- Popup on a new tab: shows today's habits with checkboxes.

## Architecture
- **Manifest V3:** content script on all tabs to trigger on a new tab, or a background with alarms.
- **Service worker:** use `chrome.alarms` to fire a check-in at a set hour (e.g. 9 PM daily) and create a notification. Also handle storage.
- **Permissions:** `"storage"`, `"alarms"`, `"notifications"`.

## Data Model
```js
{
  habits: {
    "<id>": { name, targetDaily: number, checkDates: [timestamps] }
  }
}
```

## Error Handling
- If the user misses a day, reset the streak (inform the user gently).

## Accessibility
- Notification text should be clear and dismissible with the keyboard.

## Tests
- Simulate marking a habit complete and verify storage. Check that the streak increments.

## Done
- Users can add habits and track daily completion with reminders.
