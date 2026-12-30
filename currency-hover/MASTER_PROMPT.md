# MASTER_PROMPT: Currency Converter on Hover

**Extension Name:** HoverConvert – Inline Currency Translator

## Requirements
- Detect currency symbols/formatting on any webpage (e.g. "$50", "EUR 30").
- On hover, show a tooltip with the conversion to the user's selected home currency (e.g. "$50 (approx. EUR 46.20)").
- Maintain real-time exchange rates (refresh daily via a public API).
- Allow the user to set "home currency" in options (e.g. USD).
- Support major currencies and common symbols.

## User Stories
- As a user, when I see "EUR 100" on a page, I want to hover and see "EUR 100 approx. $109.00".

## UX
- Small tooltip with the converted amount and rate (e.g. "= $109.00 (rate 1.09)").
- Settings page for currency selection.

## Architecture
- **Manifest V3:** content scripts on all pages, background for rate updates.
- **Content script:** scan text nodes for currency patterns using regex; wrap matches in a span with an `onmouseover` handler to show the conversion.
- **Service worker:** on install or daily, fetch rates from fixer.io or an exchange-rate API and store them in `chrome.storage`.
- **Permissions:** `<all_urls>` (for the content script) and a host permission for the exchange-rate API domain.

## Data Model
```js
{
  settings: { homeCurrency: "USD" },
  rates: { EUR: 1.09, GBP: 1.27, ... } // relative to USD
}
```

## Error Handling
- If the API fails, use the last cached rates.
- If hover fails (no rate), display "conversion unavailable".

## Accessibility
- The tooltip should have `role="tooltip"`.
- Ensure it disappears on mouseout to avoid screen clutter.

## Tests
- Navigate to a page with multiple currencies (e.g. a business news site) and verify the correct tooltips appear on hover.

## Done
- Tooltips appear correctly, rates are up to date, and settings persist.
