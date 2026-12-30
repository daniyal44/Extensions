# PriceScout - Price Comparator (Demo)

Chrome extension (Manifest V3) that reads the product on the current page and shows
price estimates from four retailers, sorted lowest first, plus a target price with
background checks and notifications.

**Demo mode:** no affiliate/API keys are used. Prices are deterministic synthetic
estimates per product (same input, same numbers) and are labelled `demo`. They are
not live retailer prices and should not be used for purchasing decisions.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #7).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open PriceScout on a product page (JSON-LD Product with an offer price is
   detected automatically) and click **Compare prices**.

## Use

- Product line shows the detected title/brand/price, or says no product was found.
- **Compare prices** renders four rows (Amazon, Walmart, eBay, Best Buy), lowest
  first, with the best row highlighted. Each row is marked `demo`.
- **Target price**: enter an amount and press **Set target**. If the current best
  estimate is already at or below it, the popup says the target is reached.
- **Settings**: enable/disable periodic checks and set the interval (default 15 min).
  The service worker re-arms its alarm and runs a check when the popup is open and
  settings change, plus on alarm and on install/startup.
- Notifications fire when the best estimate is at or below the target and is lower
  than the last notified price (avoids spam).

## Data model

```js
{
  settings: { enabled, checkMinutes, target },
  product: { title, brand, model, price, currency, url, site },
  lastResults: [{ id, name, price, currency, demo, checkedAt }],
  lastCheckedAt,
  lastNotified: { price, at }
}
```

Stored under the `pricescout` key in `chrome.storage.local`.

## How it works

- `content.js` reads only JSON-LD `Product` blocks with an `offers.price`; it returns
  `null` when no priced product exists.
- `logic.js` is pure: product validation, deterministic mock pricing (hash-based
  jitter), sorting, target checks, formatting.
- `background.js` loads `logic.js` via `importScripts`, runs checks on alarm/message
  and sends notifications.
- The popup computes the same deterministic mock set for instant feedback and stores
  it so the target/state are visible without waiting for the alarm.

## Going live with real prices

Keep the result shape and swap the source:

```js
// logic.js
async function createLivePrices(product, now) {
  const results = await fetchAffiliatePrices(product); // your API/feed
  return results.map((r) => ({ ...r, demo: false, checkedAt: now }));
}
```

Then use `createLivePrices` in the popup/background (or keep a toggle: demo vs live)
and add host permissions for the API only after the user opts in. Do not ship with
real pricing unless the data source and licensing allow it.

## Permissions

- `storage` - product, results, settings.
- `activeTab` - read the active tab when you click Compare (so the content script
  can answer for that tab).

No network requests in demo mode; no analytics.

## Tests

```sh
npm install
npm test
```

13 tests: hashing/normalization, product validation, deterministic sorted mock
prices (4 retailers, best/diff/target helpers, money formatting), content extraction
(JSON-LD and null cases), popup behavior (compare render, target reached, settings
persist, no product) and service worker behavior (check stores results and notifies,
no product means no write/notification).

## Limits and next steps

- Demo estimates only; no real prices, shipping, coupons or availability.
- No price history graph yet (only last results and last notification price).
- No per-retailer links/URLs in demo mode.
- Upgrade path: real adapter, history array + chart, "alert me by email", and a
  demo/live toggle.
