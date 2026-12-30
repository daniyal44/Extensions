# PostGenie - Social Post Assistant

Chrome extension (Manifest V3) that adds an **AI Assist** button to LinkedIn, X
(Twitter) and Facebook post composers. It rewrites your draft in a few modes and
can insert the result back into the editor.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #11).

## Demo mode vs AI

- **Demo mode (no API key):** rule-based rewriting in `logic.js` - formal tone
  (contraction expansion), hashtags (up to 3 keyword hashtags), rephrase
  (removes filler words and punctuates), and shorten (keeps text within 280 chars).
  Nothing leaves your browser.
- **AI mode:** add an API key in **Options**; the service worker calls an
  OpenAI-compatible chat-completions endpoint and returns only the post text.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open a post composer on LinkedIn/X/Facebook. Click **AI Assist**.
5. Pick a mode, review the prefilled text, click **Generate**, then **Insert into
   post** or **Copy**.

For AI: click the toolbar icon (opens options) or go to the extension options,
paste a key, optionally change endpoint/model/default mode, and save.

## How it works

- `content.js` detects the editor via per-platform selectors, injects the floating
  **AI Assist** button, and builds a dialog (mode, text, generate, insert, copy).
  Insertion focuses the editor, selects its contents and uses
  `document.execCommand('insertText')` so the page's framework sees an input event;
  textareas are handled with value + input event.
- `background.js` owns the API call so the key stays in the extension and is not
  exposed to the page. Without a key it delegates to `demoEnhance`.
- `logic.js` is pure: platform detection, contraction expansion, hashtag extraction
  (stopword-filtered, de-duplicated), shortening, and the four demo modes.

## Data and permissions

- `storage` - optional API key, endpoint, model, default mode.
- `activeTab` - active tab access when invoking the extension.
- Host permission for `https://api.openai.com/*` for the optional AI call.

If you configure a different endpoint, add its host permission (or use an
OpenAI-compatible proxy). The key is stored in `chrome.storage.local` and is never
sent to any service other than the configured endpoint.

## Tests

```sh
npm install
npm test
```

14 tests: platform detection, hashtag extraction (unique, stopword-free, capped),
each demo mode (hashtags appended, contractions expanded, filler removal,
280-char shortening), empty-input rejection, content-script button/dialog and
generate/insert flow with a stubbed background, options save/clear, and background
demo vs API call (headers/body, API error passthrough).

## Limits and next steps

- DOM selectors vary by site/revision; LinkedIn/X/Facebook can change their
  editor markup. If the button does not appear, the selectors in `logic.js`
  (`PLATFORMS`) need a small update.
- No scheduling, posting, or analytics; no image/link previews.
- The demo engine is rule-based, not an LLM; quality is intentionally simple.
- Upgrade path: tone/length presets, emoji/CTA suggestions, history of generated
  posts, and per-platform default modes.
