# MASTER_PROMPT: Social Media Post Drafter

**Extension Name:** PostGenie – AI Social Post Writer

## Requirements
- On LinkedIn, Twitter and Facebook post editors, add an "AI Assist" button.
- When clicked, send the draft text to GPT-4 (or the user's chosen model) with an instruction to improve style, brevity, or add hashtags.
- Replace or append the draft with the AI-generated version.
- Allow the user to select a mode: "Formal Tone", "Add Hashtags", "Rephrase for Engagement", etc.
- Keep a history of edits locally (undo/redo).

## User Stories
- As a user, I draft a post and want it polished as a LinkedIn update. I click "AI Assist" to refine it.
- As a user, I want to auto-generate hashtags related to my text.

## UX
- Inject a dropdown or icon in the post editor toolbar labelled "AI Assist".
- Provide options in a small dialog (radio buttons).
- Show a loading indicator while waiting for the AI response.

## Architecture
- **Manifest V3:** content script to interact with the social media DOM, background for API calls.
- **Content script:** detect when on a post editor (LinkedIn: `div[role='textbox']`, Twitter: `div[aria-label='Tweet text']`) and insert UI elements.
- **Service worker:** handles sending text + prompt to the AI API and returns the rewritten text to the content script.
- **Permissions:** `"activeTab"`, host permission for the AI API domain, and content scripts on `*.linkedin.com`, `*.twitter.com`, etc.

## Data Model
No persistent data is needed, except maybe storing the last API key.

## Error Handling
- If the API rate limit is hit, show an error tooltip.
- If the user leaves the page mid-request, cancel gracefully.

## Accessibility
- The button and dialog use `aria-label`.
- Ensure focus moves to a confirmation when the AI text is replaced.

## Tests
- Enter example text on LinkedIn, use AI Assist, and verify the output is improved (manual inspection).
- Test hashtag generation and insertion.

## Done
- The extension appears on supported sites; the text is improved as expected and pasted back.
