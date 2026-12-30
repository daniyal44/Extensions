# HoverConvert - Currency on Hover

Chrome extension (Manifest V3) that shows a small tooltip when you hover over a
price: it converts the amount to your home currency using rates stored locally.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #9). No API key required.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the toolbar icon, pick a **Home currency**, optionally press
   **Update rates now**, then hover any price on a page.

## Behaviour

- Uses the caret position under the mouse to find the hovered text node, then
  finds the nearest currency amount (symbol `$ € £ ₹ ¥ ₩`, or codes like `USD`,
  `EUR`, `INR`, `PKR`, `JPY`, in any order).
- Tooltip: `EUR 45.50` → `≈ 50.56 USD (1 EUR = 1.1111 USD)`.
- If the currency is already your home currency it still shows the amount and the
  rate line. If a rate is missing, the tooltip says "Rate unavailable".
- Tooltip hides on mouse leave and on scroll.
- Rates come from the free, key-less `open.er-api.com` endpoint (USD base),
  refreshed on install/start and daily by the service worker, plus on demand from
  the popup. If the network fails, the last stored rates are kept; if there are
  none, built-in fallback estimates are used (labelled as fallback).

## Data model

```js
{
  homeCurrency: 'USD',
  rates: { USD: 1, EUR: 0.92, INR: 83.5, /* units per USD */ },
  updatedAt: 1700000000000,
  source: 'api' | 'default'
}
```

Stored under the `hoverconvert` key in `chrome.storage.local`.

## Permissions

- `storage` - home currency, rates, last update.
- `host_permissions` for `https://open.er-api.com/*` - rate refresh only.

No page content is sent anywhere; the content script reads the hovered text node
locally and never transmits it.

## Tests

```sh
npm install
npm test
```

15 tests: amount detection (symbols, codes, amount-then-code, no matches),
number parsing (`1,299.00`, `45,50`, `1.234,56`, `1,234`), conversion through USD
and missing-rate handling, formatting, nearest-amount selection, fallback rates,
tooltip render and hide (content script), popup select/change/update success and
failure, and service worker refresh success/failure with stored rates preserved.

## Limits and next steps

- Only the hovered text node is scanned; amounts split across elements/lines are
  not joined.
- `¥` is treated as JPY and `₩` as KRW; some symbols are ambiguous.
- No automatic "convert all prices" highlight mode yet (tooltip only).
- Upgrade path: per-site overrides, price history, keyboard shortcut, and a
  "show original + converted" inline mode.
