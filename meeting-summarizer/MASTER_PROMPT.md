# MASTER_PROMPT: Meeting Summarizer

**Extension Name:** CallRecap – Live Meeting Summary

## Requirements
- When on a web-based meeting (e.g. Google Meet, Zoom web), provide a button to "Start recording".
- Capture audio from the meeting (using the Web Audio API or Chrome's `tabCapture` with user consent).
- Transcribe audio using an ASR engine (built-in Whisper or a cloud API).
- After the meeting, or on demand, use GPT-4 to generate a summary of key points and action items from the transcript.
- Display the summary in a popup or side panel.
- Allow saving the summary text or exporting it.
- Handle recorded video conferences similarly (user can input a recorded MP4 and get a summary).

## User Stories
- As a meeting attendee, I click "Recap Meeting" and get an instant text summary.
- As a user, I can download the text or copy it to clipboard.

## UX
- Place a toolbar icon that activates only on known meeting URLs (meet.google.com, etc.).
- On click, show an overlay panel with "Start Recording" / "Stop" and, after stopping, display the summary.

## Architecture
- **Manifest V3:** content script for page interaction, background for processing.
- **Content script:** injects a "Recap" button on the meeting page.
- **Service worker:** captures audio streams (requires `tabCapture` permission), sends audio chunks to transcription, then feeds the transcript to GPT.
- **Permissions:** `"activeTab"`, `"tabCapture"`, host permission for the transcription API (if used), and any AI service domains.

## Data Model
- Transcript: array of text segments with timestamps.
- Summary: text.

## Error States
- If audio capture fails (permissions), prompt the user.
- If the summary exceeds the token limit, truncate with the most important points.

## Privacy
- Clearly warn the user that audio will be processed.
- Optionally allow local transcription via WebAssembly models (if possible).
- Do not store transcripts long-term (only within the extension session).

## Accessibility
- The "Start" button should have an `aria-label`.
- Provide text alternatives: after stopping, show the transcription text in addition to the summary.

## Tests
- Simulate with a short recorded audio; ensure the summary reflects the content.
- Test on Zoom, Google Meet, and plain video (YouTube).

## Done
- All core functionality implemented, no console errors, meets privacy guidelines.
