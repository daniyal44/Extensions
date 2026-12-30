# Reader Mode - Distraction-Free View

Chrome extension (Manifest V3) that extracts the main article text from the
current page and shows it in a clean overlay with themes, text size and width.
Local extraction - **no API key and no network**.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #20, the last one).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open an article page and click the floating **Reader** button.
5. Adjust theme (Light/Dark/Sepia), text size and width. Use **Copy** or
   **Save** (saved readings live in chrome.storage, newest first, max 50).

## How extraction works

- Candidate containers: `article`, `main`, `[role="main"]`, then any `div`.
- Each candidate is cloned, noisy nodes are removed (`script`, `style`, `nav`,
  `aside`, `footer`, `form`, `iframe`, `[role=navigation/complementary]`,
  `[aria-hidden]`), and its text is measured. The longest wins.
- If nothing reaches 200 chars, the body clone is used as a fallback.
- Text is cleaned (line/space normalization, blank lines collapsed), capped at
  200k chars, and split into paragraphs (`chunkText`).

## Settings and storage

```js
{ theme: 'light' | 'dark' | 'sepia', fontSize: 14-24, width: 400-1200 }
```

Stored under the `reader` key; changing controls saves immediately.

Saved readings:

```js
{ readings: [{ title, url, excerpt, savedAt }] }  // max 50
```

## Tests

```sh
npm install
npm test
```

11 tests: text cleanup, word/reading-time estimates, excerpt truncation,
paragraph chunking, settings clamping/defaults, themes; background save order and
50-entry cap; and content overlay opening with article text (noise removed),
theme application, and close behavior.

## Limits and next steps

- Extraction is heuristic: pages without a clear article container may include
  extra text, and links/images/tables/headers are not preserved (text only).
- No readability score/line-break optimization, no reader mode for PDFs or
  infinite-scroll feeds.
- Saved readings hold excerpts, not full text, and are not synced.
- Upgrade path: full-text saving, readable link/citation extraction, per-site
  remember settings, and reading-list dashboard.
