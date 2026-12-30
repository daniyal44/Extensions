# MASTER_PROMPT: Cross-Site Wishlist Collector

**Extension Name:** WishCollector – Universal Wishlist

## Requirements
- On any shopping site, the extension icon or a context menu "Add to Wishlist" must be available.
- When invoked, capture the current page's product info: title, price, image URL and page URL.
- Store items in a unified wishlist (in `chrome.storage.local` or synced cloud if the user logs in).
- Provide a popup or page view that displays saved wishlist items (with image, name, price and original site).
- Allow organising items into multiple lists/categories (e.g. "Birthday", "Wishlist").
- Optional: share or export the wishlist (via link or CSV).

## User Stories
- As a user, I can click "Add to Wishlist" and confirm the item is saved.
- As a user, I can view all saved items sorted by date added.
- As a user, I can delete items or move an item to a new list.

## UX
- Use the browser action popup to list wishes. Each entry shows thumbnail, name, price and "Remove".
- Include "Manage Lists" in a submenu.

## Architecture
- **Manifest V3:** content script to scrape product info, background for storage.
- **Content script:** on "Add to Wishlist", extract product details using site-specific selectors or Open Graph metadata. Provide a fallback prompt if needed.
- **Service worker:** receives data from the content script and saves it to storage. Handles popup interactions for organising lists.
- **Permissions:** `"activeTab"`, `"storage"`, and host permissions for shopping domains.

## Data Model
```js
{
  lists: {
    "Default": {
       items: [
         {id, site, title, image, price, url, addedAt}
       ]
    },
    "Wishlist": {...}
  }
}
```

## Error Handling
- If the scraper fails (e.g. no price found), prompt the user to enter details manually in the popup.

## Tests
- Save items from Amazon and eBay, and verify they all appear in the popup.
- Rename a list and move an item to a new list.

## Done
- Items from multiple sites are correctly saved and listed; data persists and syncs properly.
