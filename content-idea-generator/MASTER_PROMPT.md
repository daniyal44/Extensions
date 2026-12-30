# MASTER_PROMPT: In-Page Content Idea Generator

**Extension Name:** IdeaSpark – Instant Content Suggestions

## Requirements
- On any webpage, add a "Generate Ideas" icon in the toolbar.
- When clicked, grab the page's title and any selected text.
- Send it to GPT-4 with a prompt: "Suggest 3 content ideas or headlines related to this page."
- Show the suggestions in a small popup with clickable copy buttons.
- Do not store history (optional: allow the user to save favourite ideas).

## User Stories
- As a blogger, I visit a news article and want to brainstorm related post titles.

## UX
- Toolbar icon (puzzle piece) to open the ideas popup.
- Popup lists ideas as bullet points; each has a "Copy" button.

## Architecture
- **Manifest V3:** background listens to icon clicks, content script if needed.
- **Content script:** could retrieve the page title and selection if the user has selected text.
- **Service worker:** formats the prompt, calls the LLM API, and returns the ideas.
- **Permissions:** `"activeTab"` and the AI API domain.

## Data Model
Cache is optional; the simplest approach is stateless.

## Error Handling
- If the API returns an error, show "No ideas at this time".

## Accessibility
- The popup is keyboard-navigable; copy buttons are `<button>` elements.

## Tests
- Click on example pages and verify plausible ideas are returned.

## Done
- It always returns 3 distinct, creative ideas relevant to the content.
