# Meeting Summarizer - Demo

Chrome extension (Manifest V3) that turns a pasted meeting transcript into a summary,
key points and action items. The demo engine runs locally with rule-based scoring:
no API key, no audio capture, no network calls.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #3). The real version needs
`tabCapture`/microphone + speech-to-text and an optional LLM; those are not wired up
yet. This version handles the part that is useful immediately: pasting a transcript
(from a recorder, notes, or a calendar doc) and getting a structured result.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open the extension, paste a transcript, click **Summarize**.

## Output

- **Summary** - up to three key sentences, in original order.
- **Key points** - up to five sentences ranked by signals: numbers/dates, decision
  and plan vocabulary, and the first sentence.
- **Action items** - up to five sentences containing action language
  ("need to", "will", "should", "follow up", "action item", ...). Duplicate lines
  are removed.
- **History** - the last five results are stored locally; click one to restore it.

## Demo engine rules (logic.js)

- Text is split on newlines and sentence punctuation, cleaned, and deduplicated
  (case-insensitive), max 400 characters per sentence.
- Key-point score: +2 first sentence, +2 contains a digit, +3 decision/plan keyword,
  +1 action wording. Top five are kept and re-ordered by position.
- Action items keep the original order and stop at five.
- Empty or whitespace-only input shows an error and saves nothing.

## Files

- `manifest.json` - MV3 manifest (`storage` only)
- `logic.js` - pure splitting/scoring logic
- `popup.html` / `popup.css` / `popup.js` - popup UI and history
- `test/logic.test.js` - unit tests for splitting and scoring
- `test/popup.test.js` - jsdom tests (summarize, empty input, history restore, clear)
- `package.json` / `.gitignore` - test script and jsdom dev dependency
- `MASTER_PROMPT.md` - original build specification

## Permissions

- `storage` - saved history (last five summaries).

No network, no account, no analytics. Transcript text stays in the extension storage
while it is in history; clear the history if that matters for sensitive meetings.

## Tests

```sh
npm install
npm test
```

11 tests: summarizer logic (splitting, duplicates, action detection, ranking, caps)
and popup behavior (summarize, empty input, history restore, clear).

## Limits and next steps

- No audio/tab capture or transcription yet; the transcript is pasted manually.
- No LLM rewriting: the summary selects sentences, it does not paraphrase.
- No speaker labels, translation, or meeting metadata (title/date).
- Upgrade path: add `tabCapture` + ASR to produce the transcript, then call the same
  summarizer; optionally add an LLM step that receives the transcript and returns JSON
  in the same shape (`summary`, `keyPoints`, `actionItems`).
