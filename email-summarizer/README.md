# ThreadPeek - Email Thread Summarizer

Chrome extension (Manifest V3) for Gmail and Outlook web. A **Summarize thread**
button opens a modal with the thread text; the extension produces a summary, key
points and action items locally, or via your own AI endpoint.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #13).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open a thread in Gmail/Outlook web. Click **Summarize thread**.
5. Review/edit the extracted text, choose mode (bullets or short paragraph) and
   sentence count, click **Summarize**, then **Copy summary**.

## How the local summary works

- Text is normalized (line/space cleanup) and split into sentences.
- Each sentence is scored by word frequency (stopwords removed) plus a boost for
  the first sentence (and last sentence in longer threads), normalized by length.
- The top sentences are picked, then returned in original order.
- `keyPoints` are the top 1-3 picked sentences; `actionItems` are sentences
  matching action cues (please, can you, need to, deadline, follow up, let me
  know, weekday deadlines).
- `bullets` mode prefixes each chosen sentence with a bullet; `short` mode joins
  them into one paragraph.

## AI mode

Options page: API key, OpenAI-compatible endpoint and model. Without a key all
summaries are local. With a key, the service worker sends the thread and returns
only the model text (no key points/action items, since the model output is used
as-is). The key stays in `chrome.storage.local`.

## Permissions and data

- `storage` - optional API key/endpoint/model.
- `activeTab` - active tab access when invoking the extension.
- Host permission for `https://api.openai.com/*` for optional AI calls.

No analytics, no account, no email upload to any server by default.

## Tests

```sh
npm install
npm test
```

15 tests: text cleanup, sentence splitting, summary/cap/word counts, bullet vs
short output, action-item detection and empty case, empty-input rejection,
determinism, content modal prefill and summarize flow with a stubbed background,
background local vs API call (headers/body and error passthrough), and options
save/clear.

## Limits and next steps

- Thread text comes from a small set of DOM selectors with a body-text fallback;
  Gmail/Outlook markup changes can affect what is captured, so the modal lets you
  edit/trim the text before summarizing.
- Local summaries are extractive (they pick existing sentences), not abstractive.
- AI mode returns only the model text; key points/action items are not derived
  from the model output.
- No Gmail/Outlook API authentication, threading metadata, or scheduling.
- Upgrade path: abstractive local summaries, per-language support, action-item
  owners/dates extraction, and saved summary history.
