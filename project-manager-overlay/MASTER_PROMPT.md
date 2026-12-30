# MASTER_PROMPT: Project Manager Overlay

**Extension Name:** WebTasker – In-Page Task Overlay

## Product Requirements
- Inject a collapsible sidebar on every webpage that allows creating and managing tasks.
- Sidebar shows a list of tasks with title, optional due date, status (todo/done), and project tags.
- User can select text on the page and click "Add Task" to create a new task with that text as the title.
- Sidebar must persist tasks per domain (store in `chrome.storage.local`).
- Support basic task actions: add, edit, delete, mark done, add due date.
- Sync with Trello/Asana optionally: allow user to enter a Trello board or Asana project ID in settings, and tasks will be created there (use respective APIs with OAuth or API keys).
- Sidebar should hide/show via a toggle button in the browser toolbar and a mini floating button on each page corner.

## User Stories
1. As a user, I want to click text on any page and quickly turn it into a task, so I don't forget important points.
2. As a user, I want to organize tasks by project or priority tags, to keep context.
3. I can toggle the task sidebar open/closed so it doesn't obstruct content.
4. I can set reminders for tasks (if due date is set, get Chrome notification at due time).

## UX & UI
- Sidebar UI: simple panel (similar to a to-do list) with a text input and an "Add" button on top. Each task line shows [ ] or [x] toggle, title, due-date field, and a three-dot menu (edit/delete).
- Floating action: a small fixed "+" button in the bottom-right for adding a task (opens a quick-add prompt).
- Settings page: to input Trello/Asana credentials and map tags.

## Architecture
- **Manifest V3:** declare an action icon, content scripts (all URLs), and a background service worker.
- **Content script:** injects HTML/CSS for the sidebar and "+" button into pages; handles UI events (adding tasks, toggling sidebar).
- **Service worker (background):** manages alarms for due-date notifications, listens for storage changes, and handles API calls to Trello/Asana (`fetch` or `chrome.identity` for auth).
- **Permissions:** `"storage"`, `"notifications"`, `"activeTab"`, plus host permissions for Trello/Asana API URLs, e.g. `https://api.trello.com/*`.

## Data Model (in storage)
```js
{
  tasks: {
    "<taskId>": {
      title: string,
      createdAt: timestamp,
      done: boolean,
      dueDate: timestamp|null,
      tags: [string],
      pageDomain: string
    },
    ...
  },
  settings: {
    trelloKey: string, // or OAuth token
    asanaToken: string,
    defaultTags: [string]
  }
}
```

## Messaging
Content script sends `chrome.runtime.sendMessage` to the background when a task is added/updated, so the service worker can schedule alarms or sync to external APIs.

## Error States & Validation
- If Trello/Asana sync fails (e.g. invalid token), show an error notice in the UI.
- Validate due dates (no past dates).
- Handle denied permissions gracefully (e.g. if storage quota reached).

## Privacy/Security
- All data stored locally unless the user opts into cloud sync (via Trello/Asana).
- Only request Trello/Asana permissions if the user clicks "Connect".
- No tracking or analytics.

## Accessibility
- Sidebar and buttons must be keyboard-navigable (`tabindex` on inputs and buttons).
- Provide `aria-label` on buttons (e.g. "Add Task").
- Ensure color contrast for text on the sidebar (dark text on light background).

## Testing / Acceptance Criteria
- Unit test: task-creation logic (adding a task increments count).
- Integration test: after adding a task, it appears in the sidebar and persists after refresh.
- Manual test: tasks with due dates trigger Chrome notifications.
- The extension should work on a page like example.com, injecting the UI and storing tasks by that domain.

## Definition of Done
- Code implements all listed features.
- Manifest V3 format valid.
- Permissions are minimal.
- Passes functional tests above.
- README contains instructions on usage.
