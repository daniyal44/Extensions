# MASTER_PROMPT: Multi-Site Price Comparator

**Extension Name:** PriceScout – Cross-Retail Price Finder

## Requirements
- When browsing a product page (detected by URL or by user action), query at least 3 major retailers (e.g. Amazon, Walmart, eBay) for the same product.
- Identify product matches by title or UPC (if available).
- Display an overlay panel showing each retailer's price and link, sorted cheapest first.
- Include shipping costs where easily obtainable.
- Optionally show a simple price-history graph for each (via an affiliate API or web scraping).
- Allow setting a target-price alert: notify when any retailer goes below the threshold.

## User Stories
- As a user, I click a button and see a side-by-side price comparison of the current item.
- As a user, I can click a price to go directly to that retailer's product page.

## UX
- Insert a fixed floating "Compare Prices" button on product pages.
- Overlay is a table: columns = retailer, price, rating (if available), "View" button.
- Color-highlight the best price.

## Architecture
- **Manifest V3:** content script on product sites, background to fetch data.
- **Content script:** on click, extract the product name/SKU from the page and send it to the background.
- **Service worker:** receives the query and uses `fetch` on known retailer search APIs or page-scraping endpoints (or affiliate feeds) to get price data. Requires host permissions for those retailer domains (e.g. `https://api.amazon.com/*`).
- **Permissions:** `"activeTab"`, `"storage"` (for user settings), and host permissions for retailer APIs.

## Data Model
Temporary: gather data each time. Store the user's price-alert settings in `chrome.storage`.

## Error Handling
- If a retailer API fails, skip it and show "N/A".
- If no match is found, display "No data".

## Privacy
- No user data is needed except an optional affiliate ID.

## Tests
- On an Amazon product, compare prices from Walmart and eBay. Verify the correct lowest price is highlighted.
- Simulate a price drop and ensure the alert triggers.

## Done
- The comparison panel appears with accurate prices; the user can navigate to deals.
