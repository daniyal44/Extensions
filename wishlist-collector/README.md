# WishCollector - Universal Wishlist

Chrome extension (Manifest V3) that saves products from any shopping page into one
local wishlist, organized in named lists. Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md)
(rank #6). No AI, no account, no sync.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open WishCollector from the toolbar on any shopping page.

## Use

- **Use current page** asks the active tab's content script for product data
  (JSON-LD Product, `og:title`, `og:image`, `product:price:amount`). It fills the
  form; check the details and click **Add to wishlist**.
- Manual add works anywhere: title, price (accepts `1299`, `$1,299.00`, `€45,50`,
  `1.234,56`), currency, image URL, list and note.
- **Lists**: create named lists (Gifts, Home, ...). New items can go into any list.
- **Items**: filter by list, change an item's list with the dropdown, or delete it.
  Items show a thumbnail, title link, price, list and site.

## Data model

```js
{
  items: [{
    id, title, price (number|null), currency, image, url, site,
    list, note, createdAt
  }],
  lists: ['Default', 'Gifts']
}
```

Stored under the `wishcollector` key in `chrome.storage.local`.

## How it works

- `content.js` answers a `get-product` message by reading only meta tags and
  JSON-LD blocks; it does not scrape arbitrary page text.
- `popup.js` handles the form, lists, filtering and deletion, and persists through
  `chrome.storage.local`.
- `logic.js` is pure (price parsing, normalization, sorting, filtering) and is used
  by both the popup and the node tests.

## Permissions

- `storage` - items and lists.
- `activeTab` - read the active tab when you click **Use current page** (so the
  content script can answer for that tab).

No network requests, no analytics, no account. Product data stays in your browser.

## Tests

```sh
npm install
npm test
```

16 tests: price parsing (comma/dot/space formats), item validation (title, price,
url/image schemes), add/remove/move, list filtering and sorting, price formatting,
popup behavior (manual add, filter, delete, new list, capture-and-add, empty title)
and content-script extraction (JSON-LD + og:image, meta fallback, malformed JSON-LD).

## Limits and next steps

- Capture is per page and manual (one click, then review and add). It does not
  auto-detect every product card.
- No sharing/export link, CSV export, price history or price alerts yet.
- No cross-device sync (storage.local only).
- Upgrade path: export/import JSON, price-drop alerts, "move all to list", and a
  dashboard with totals per list.
