# ShortIdea - YouTube Shorts Idea Miner

Chrome extension (Manifest V3) that generates YouTube Shorts ideas from your
channel title and recent video titles, shows them in a panel, and caches them per
channel. No API key required.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #12).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open a YouTube channel page. A **Shorts ideas** button appears bottom-right.
5. Click it to open the panel with ideas; **Refresh ideas** regenerates after the
   cache expires.

## Ideas

Each idea includes a title, a hook line, a format (List / Tutorial / Mistakes /
Beginner guide / Challenge), hashtags (including `#Shorts`), and a deep link to a
YouTube search for that idea.

Ideas are built from keywords extracted (stopword-filtered, de-duplicated) from
the channel title and the first 20 video titles on the page. With no usable
context it falls back to generic themes.

## Caching and data

```js
{
  cache: {
    "<channelKey>": { ideas: [...], createdAt, channelTitle }
  },
  settings: { count: 5, ttlMinutes: 30 }
}
```

Stored under the `shortidea` key in `chrome.storage.local`. The channel key is the
channel ID (`/channel/UC...`) or handle (`/@name`), falling back to a slug of the
page title. Fresh cache (< TTL) is returned without regenerating.

## Permissions

- `storage` - cache and settings.
- `activeTab` - active tab access when invoking the extension.

No network requests in demo mode; no analytics.

## Tests

```sh
npm install
npm test
```

12 tests: keyword extraction (stopwords, dedupe, limit), title normalization
(blank/duplicate/30 cap), idea generation (count, required fields, `#Shorts`,
encoded search URLs, unique titles, generic fallback, determinism, count clamping
0->1 and 25->10), content panel rendering and refresh, and service worker cache
behavior (first miss + hit, per-channel entries, missing key error).

## Limits and next steps

- Video titles are read from common YouTube DOM selectors; a page redesign can
  change them (`content.js` selector list).
- Ideas are templates from keywords, not real trend/Amazon-style data. No
  transcripts, no view counts, no competitor analysis.
- Refresh is manual; the cache is not background-refreshed.
- Upgrade path: YouTube Data API (channel uploads + video tags) behind an opt-in
  key, LLM idea expansion, saved/favorite ideas, and export to a doc.
