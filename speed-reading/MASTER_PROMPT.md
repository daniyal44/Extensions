# MASTER_PROMPT: Speed-Reading/Focus Enhancer

**Extension Name:** ReadFlow – RSVP Speed Reader

## Requirements
- On any article text (news, blog), provide a mode to speed-read.
- When activated (via the toolbar icon), hide other content and display one word (or a small chunk) at a time at a user-set words-per-minute rate.
- Allow the user to pause/play and adjust speed in real time.
- Provide a "Reading Ruler" mode as an alternative (a horizontal band that follows the scroll).

## User Stories
- As a reader, I want to double my reading speed with comprehension by focusing on one word at a time.

## UX
- Simple overlay with the word display, play/pause button and a speed slider.
- Exit button to return to normal.

## Architecture
- **Manifest V3:** content script to transform the page into RSVP mode.
- **Service worker:** not needed beyond possibly storing user preferences.
- **Permissions:** `<all_urls>` for a content script on text-heavy pages.

## Data Model
Store the user's preferred WPM in `chrome.storage`.

## Error Handling
- If the page has no main article text, notify the user.

## Accessibility
- Offer a high-contrast mode for display.

## Tests
- Run on a sample article and verify the words flash at the correct interval.

## Done
- Speed-reading mode functions smoothly; the user can adjust settings and exit back.
