# MASTER_PROMPT: Quick Notes & To-Do Sidebar

**Extension Name:** PageNotes – Contextual Notes and Todos

## Requirements
- Inject a toggleable sidebar on every page to take quick text notes and simple to-dos.
- Notes are automatically tagged by website domain.
- Support basic formatting (bullets/checklists).
- Data is synced to `chrome.storage`; allow optional export to CSV or Google Drive.
- On page load, the sidebar shows saved notes for that domain.
- Remembers scroll position and state (collapsed/expanded).

## User Stories
- As a user, I click the extension icon and a notes panel slides in.
- As a user, I type a note and it is saved instantly.
- As a user, I add a checkbox item and check/uncheck it.

## UX
- Sidebar with two tabs: "Notes" (free text area) and "To-Do" (checklist).
- Floating action button to toggle the panel (and an in-page icon in the bottom corner).

## Architecture
- **Manifest V3:** content scripts that match all pages, background for sync.
- **Content script:** creates the sidebar DOM, listens to input events, sends messages.
- **Service worker:** saves/restores notes from `chrome.storage`, handles export logic.
- **Permissions:** `"storage"`, `<all_urls>` for injection, optional `"identity"` if sync.

## Data Model
```js
{
  notesByDomain: {
    "example.com": { text: "user notes...", todos: [{text, done}] },
    ...
  }
}
```

## Error Handling
- If storage is full, warn the user.
- If the user tries to export without notes, disable the button.

## Accessibility
- Ensure the sidebar can be closed with the Escape key.
- Tab order: close button -> textarea -> checklist -> settings.

## Tests
- Open the sidebar on various sites; add notes and verify persistence on refresh.
- Checklist items toggle and save correctly.

## Done
- Sidebar appears on any website and retains user notes per domain.
