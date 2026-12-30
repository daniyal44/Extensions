# MASTER_PROMPT: YouTube Shorts Idea Miner

**Extension Name:** ShortIdea – YouTube Shorts Brainstormer

## Requirements
- On any YouTube channel page, add a "Get Shorts Ideas" button.
- When clicked, gather the top keywords/tags from that channel or use the channel's latest video titles.
- Send these to GPT-4 with a prompt: "Generate 5 creative YouTube Shorts video ideas for this channel."
- Display the returned list of ideas in an overlay.
- Cache results per channel to avoid repeated API calls.

## User Stories
- As a creator, I visit my channel and want inspiration for new short videos.

## UX
- Place the button below the channel banner ("Get Shorts Ideas").
- Show a small modal or side panel listing the generated ideas (each as a clickable item to search on YouTube).

## Architecture
- **Manifest V3:** content script on `youtube.com/channel/*`.
- **Content script:** insert the button; when clicked, collect channel info (via the YouTube Data API or page DOM) and message the background.
- **Service worker:** uses the YouTube Data API to fetch the channel's popular video titles/tags, constructs a prompt for GPT, and returns the result.
- **Permissions:** `"storage"`, the YouTube API domain (if used), or embed a YouTube API key.

## Data Model
Cache as `{ channelId: [ideas] }` in storage.

## Error Handling
- If GPT fails, show "No ideas found".
- If the channel has no videos, handle gracefully.

## Accessibility
- The modal should be focus-trapped; each idea is in a list with tab navigation.

## Tests
- Test on a known channel ID; verify plausible idea generation.

## Done
- Clicking "Shorts Ideas" yields relevant, creative suggestions for that channel.
