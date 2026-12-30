# MASTER_PROMPT: Citation & Reference Generator

**Extension Name:** CiteMate – Quick Web Citation Maker

## Requirements
- On any page, provide a "Generate Citation" context menu or toolbar button.
- When invoked, gather page metadata: title, author (if available), publication, date and URL.
- Present a choice of citation styles (APA, MLA, Chicago).
- Output the formatted citation text in a popup, with a "Copy to clipboard" button.
- Allow exporting multiple citations as a bibliography (e.g. "Copy all as list").

## User Stories
- As a student, I can click a button on a source page and get the correct APA reference.

## UX
- Minimalist popup showing the citation and buttons "Copy" and "Copy as List" (if multiple were added).
- Settings: select the preferred style (stored in `chrome.storage`).

## Architecture
- **Manifest V3:** content script on `<all_urls>`, background for formatting logic.
- **Content script:** on activation, retrieve `document.title`, `document.URL` and meta tags (e.g. `<meta name="author">`, `<meta name="publication_date">`).
- **Service worker:** based on the stored citation style, apply formatting rules or use a citation library (like citeproc.js).
- **Permissions:** `"activeTab"` and `<all_urls>`.

## Data Model
Keep a list of citations in storage if the user wants to accumulate multiple.

## Error Handling
- If the author or date is not found, leave it blank or ask the user.
- Validate the URL format.

## Accessibility
- Popup fields are labelled.

## Tests
- On a Wikipedia page, generate an APA citation and verify format correctness.

## Done
- Citations are formatted correctly for each style and easily copied.
