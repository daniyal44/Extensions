# ReviewGuard - Review Trust Score

Chrome extension (Manifest V3) that scores a product's reviews for signs of
manipulation using local heuristics. No AI, no account, no network.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #8).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open ReviewGuard on a product page and click **Analyze this page**, or use
   **Or paste reviews** with one review per line.

## Scoring

Start at 100 and subtract; the score is clamped to 0-100.

| Signal | Penalty |
| --- | --- |
| Duplicate review text | -8 per duplicate |
| Review shorter than 40 characters | -3 each (max -30) |
| All ratings identical (3+ rated reviews) | -15 |
| 90%+ five-star (4+ rated reviews) | -15 |
| 5+ reviews inside 24h | -15 |
| 4+ reviews inside 24h when the span is up to 7 days | -8 |
| 4+ reviews and zero verified purchases | -10 |

Labels: 80+ **High trust**, 50-79 **Mixed trust**, below 50 **Low trust**.
The popup shows the score, summary (count, average, verified count), flag pills and
a breakdown with points per signal.

## Input formats

- Page: JSON-LD `Review` and `AggregateRating` nodes are read from
  `application/ld+json` blocks (including `@graph` and nested `review` arrays).
  Reviews carry rating, body, date; verification is not present in JSON-LD, so
  page analyses can lose 10 points for "no verified purchases".
- Paste: one review per line, `rating|date|text` or plain text, with an optional
  `|true` as a fourth field for verified purchases. Example:
  `5|2024-01-01|Great battery life and comfortable to wear.|true`

## Data model and storage

```js
{ last: { result: { score, label, count, breakdown, flags, summary }, source: 'page' | 'paste', at } }
```

Stored under the `reviewguard` key in `chrome.storage.local`.

## Permissions

- `storage` - last analysis.
- `activeTab` - read the active tab when you click Analyze (so the content script
  can answer for that tab).

No network requests, no analytics. The content script only reads JSON-LD blocks;
it does not scrape page DOM text.

## Tests

```sh
npm install
npm test
```

13 tests: text normalization, line parsing (rated/plain/verified), empty input,
perfect score for varied verified reviews, duplicate penalty, the all-5-star short
burst, breakdown arithmetic and clamping, JSON-LD extraction with `@graph` plus the
no-reviews null case, and popup behavior (page analyze, paste analyze, missing
reviews opens paste mode, low score with flag pills).

## Limits and next steps

- Heuristics, not a fraud model: no embedding similarity, no account/device
  graphs, no verified-purchase lookup (unless you add a retailer API).
- Only JSON-LD is read; JS-rendered reviews without structured data need DOM
  selectors per site (fragile) or a paid data provider.
- No per-review highlighting in the page yet (the prompt asked for in-page badges).
- Upgrade path: per-review flags with snippets, in-page overlay, review history
  tracking over time, and an opt-in "explain why" report export.
