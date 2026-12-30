# Contact Scraper Pro

Scrape public contact details and listing data from the current page, or batch-scrape website URLs and Google Maps places. Leads are merged/deduped, stored locally, and exported as CSV, Excel, Word or PDF.

## Single-page fields

Each listing is one row/record with separate fields, in this order:

- **Business Name** — business/listing name (JSON-LD `name` or the card heading).
- **Email** — all emails found for that listing (joined with "; " in exports).
- **Contact Number** — all phone numbers found for that listing (joined with "; " in exports).
- **Reviews** — rating and review count, e.g. `4.5 (128)`.
- **Service** — service/category: JSON-LD `serviceType`/`category`/`additionalType`, a service/category element on the card, then the page title/h1/search URL. Place pages and unknown cases use `General`.
- **Top Rank** — position of the listing on the page (1-based).
- **Location** — address or page location.
- **Visibility** — `Featured`/`Sponsored`/`Promoted`/`Ad`/`Claimed`/`Verified` when the page shows it, otherwise `Normal`; a single page-level fallback row uses `Unknown`.
- **URL** — listing URL when available.

## Batch leads (v1.4.0)

Open the popup and click **Batch leads (websites + Maps)**, or open `leads.html` directly.

1. Choose **Websites**, **Google Maps**, or **Both**.
2. Add website URLs and/or Maps search terms/place URLs (one per line).
3. For Maps searches, add a Google Places API key. Without a key, paste Maps place URLs; bulk Maps UI scraping is not recommended (Google ToS).
4. Set the max leads and options, then click **Run leads**.

The engine opens each source in a background tab, runs the same content extraction, maps results to lead records, merges duplicates (phone/email/website domain/place ID/name+address), and saves them in `chrome.storage.local` (max 2,000). The **Saved leads** table shows all stored leads; **Export** can export all saved or the current run.

Lead columns: Business Name, Email, Phone, Address, Website, Category/Service, Rating, Reviews, Visibility, Source, Place ID, Source URL, Notes.

Exports use the same four formats (CSV/XLSX/DOCX/PDF) as the single-page view.

## Views

The popup shows an arranged **table** by default with the single-page columns above. Use the **Table / Cards** toggle to switch back to the card layout.

## Exports

Choose a format and click **Export**:

- **CSV** — UTF-8 BOM, comma-separated, one row per record.
- **Excel (.xlsx)** — one sheet with the same columns and widths (SheetJS).
- **Word (.docx)** — landscape table with one row per record (`docx`).
- **PDF (.pdf)** — landscape A4 table with page breaks and page numbers (jsPDF + autoTable).

The vendor libraries are in `vendor/` and are loaded only when you use that format.

## Use

1. Open the page (Google Maps search results, directories, etc.) or add URLs/search terms in the batch page.
2. Click the extension icon → **Scrape page** for the current tab, or **Batch leads** for multiple sources.
3. Check the results/lead table, choose a format, click **Export**.
4. If the tab was opened before the extension was loaded/reloaded, the popup attaches `content.js` automatically. If it still fails, reload the tab or check the extension's site access for the site.

## Notes

- Public page data only. Respect the site's terms, privacy/data-protection laws and Chrome Web Store policies; do not use it to collect private or sensitive data.
- Google Maps data is fetched through the Google Places API when an API key is provided; scraping Maps UI may violate Google's terms. Use official/licensed data where required.
- Detection depends on page markup (JSON-LD, rating elements, repeated cards). Pages without that structure may produce one page-level row.
- PDF uses standard PDF fonts (Latin/WinAnsi), so Urdu/emoji may not render. DOCX/XLSX store Unicode.
- The single-page popup caps at 100 rows; the content script caps at 50 cards/listings. Batch runs cap at 2,000 saved leads and the per-run limit set in the UI (default 200).