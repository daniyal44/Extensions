# MASTER_PROMPT: Email Thread Summarizer

**Extension Name:** ThreadPeek – Gmail Summary Helper

## Requirements
- Integrate with Gmail (and optionally Outlook Web) UI.
- Add a "Summarize Thread" button in the email toolbar.
- On click, retrieve the full email thread (all messages in view).
- Send the concatenated text to GPT-4 with a prompt to extract key points and action items.
- Display the summary (with bullet points) in a modal dialog or sidebar.

## User Stories
- As a user, I can quickly see the gist of a long email conversation without reading all emails.

## UX
- Button in Gmail's action menu labelled "Summarize".
- Modal shows the summary in clearly formatted text with copy-to-clipboard.

## Architecture
- **Manifest V3:** content script on `mail.google.com`, background for API.
- **Content script:** collect the email thread text from DOM (expand all) when the user clicks the button; send the text to the service worker.
- **Service worker:** calls the LLM API with the conversation and prompt; returns the summary.
- **Permissions:** `"activeTab"` and host permission for the AI API domain.

## Data Model
No storage is needed beyond the session.

## Error Handling
- If the thread is too large, show a warning (e.g. split into parts).
- If there is no summary, show an error message.

## Accessibility
- Ensure the modal is labelled and focusable.
- Support closing with the keyboard (Esc).

## Tests
- Summarize a dummy email thread and verify the summary covers all emails.

## Done
- The summary captures the main points; the UI is smooth in Gmail.
