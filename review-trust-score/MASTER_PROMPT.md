# MASTER_PROMPT: Fake-Review Trust Score

**Extension Name:** ReviewGuard – Estimate Review Reliability

## Requirements
- On any product listing (Amazon, Yelp, etc.), add a "Review Trust Score" badge near the review summary.
- Compute a score (0-100) indicating the likelihood of authentic reviews.
- Use heuristics: percentage of 5-star reviews, variance of ratings, frequency spike detection (many reviews in a short time), and common fake keywords.
- Optionally call an AI model with the review text for a credibility check.
- Display an explanation (e.g. "High 5-star ratio; suspicious spike in the last week").

## User Stories
- As a user, I quickly see if a product's reviews seem reliable or not.

## UX
- Place a small panel or banner showing "Trust Score: 72/100" with a hover tooltip of key reasons.

## Architecture
- **Manifest V3:** content script on review pages only.
- **Content script:** scrape all visible reviews (via DOM) and ratings, compute features (e.g. review count over time), and send data to local processing.
- **No background needed:** all logic can run in the content script.
- **Permissions:** just `<all_urls>` to run on shopping sites.

## Data Model
Not persistent; compute the score on demand.

## Error Handling
- If the content script fails (e.g. unexpected page layout), show "Score unavailable".

## Accessibility
- The tooltip text must be read by screen readers.

## Tests
- On test pages with synthetic reviews, verify the score matches expectations (e.g. 100 for all 5-star).

## Done
- The score is computed on multiple sites; explanations match the evidence.
