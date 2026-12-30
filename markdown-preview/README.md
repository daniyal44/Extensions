# MdPreview - Markdown Preview

Chrome extension (Manifest V3) with a split-pane Markdown editor and live HTML
preview. Pure local rendering - **no API key and no network**, so demo mode works
immediately. Later, an optional AI layer (summarise/translate) can be added with
your own key.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #17).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the MdPreview toolbar icon.
5. Type/paste Markdown on the left; the preview updates about 200 ms after you
   stop typing. Use **Load sample**, **Clear**, **Copy HTML** or
   **Download HTML**.

## Supported Markdown

- Headings (`#`..`######`) with slug ids, paragraphs, `---` rules, blockquotes.
- Fenced code blocks with language class (`js`, `python`, ...) and escaped content.
- Pipe tables with header/body separation.
- Unordered (`-`, `*`, `+`) and ordered (`1.`) lists.
- Inline `` `code` ``, `**bold**`, `*italic*`, links `[text](url)` and images.

Safety: raw HTML from the source is escaped, and link/image URLs with
`javascript:`, `data:` or `vbscript:` schemes are replaced with `#`
(`safeUrl`).

## Toolbar

- Word/character stats and an estimated reading time (~200 words/min).
- Copy HTML copies the rendered body; Download HTML saves `preview.html` via a
  Blob and a temporary anchor.

## Permissions and data

- `storage` is reserved for future settings (no data is written by default).
- No network requests, no analytics, no uploads.

## Tests

```sh
npm install
npm test
```

13 tests: escaping, URL scheme blocking, inline formatting, heading slugs, fenced
code escaping, table parsing (separator excluded), lists/quotes/hr, raw HTML
escaping, word/reading stats; background render (including empty input) and the
dashboard sample render plus live typing updates.

## Limits and next steps

- No footnotes/reference links, task lists, math/LaTeX, emoji shortcodes or
  GitHub alert syntax; no table alignment/colspan.
- No PDF export (HTML export only); no drag/drop file loading yet.
- No document storage/history; everything lives in the current tab.
- Upgrade path: file open/save, saved snippets, option for sanitized raw HTML,
  and an optional AI summary/translation step behind your own API key.
