# HookRelay - Webhook Event Log

Chrome extension (Manifest V3) with a dashboard page (also the new tab) that
simulates an incoming webhook endpoint: log events with path/method/headers/body,
filter them by path and action, inspect them, replay them and delete/clear the log.
Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #15).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the HookRelay toolbar icon (or open the dashboard page).
5. Fill path/method/headers/body and click **Send event**. Each event appears in
   the list with its action and size; use **Replay** to reprocess it and
   **Delete**/**Clear all** to manage the log.

## How it works

- `logic.js` is pure: header parsing, body/JSON detection, action extraction
  (`action`, `type`, `event` or `name`), event building, filtering, sorting,
  replay and stats.
- `background.js` persists up to 200 events (newest first) under the `hookrelay`
  storage key and handles log/list/replay/delete/clear messages. Event ids are
  timestamp+random so concurrent sends stay unique.
- The dashboard renders filtered cards, shows replay results and clears/loads from
  the service worker.

## Events

```js
{
  id, receivedAt, method, path, headers,
  body, rawBody, isJson, action, size
}
```

`body` is the parsed JSON object when the body is valid JSON (otherwise null with
the raw text kept in `rawBody`). `size` is the byte length of the raw body.

## Replay

Replay returns `{ ok, replay: { replayedAt, originalId, path, method, action,
payload, result: { status: 200, note } } }`. This is a local reprocessing demo,
not an HTTP re-send to a remote server (no outbound request is made).

## Tests

```sh
npm install
npm test
```

16 tests: header/body/action parsing, event building (defaults, invalid JSON,
size), filtering (path+action, case-insensitive), sorting without mutation, replay
and stats, background log/list/replay/delete/clear, and dashboard send/filter/
replay flows with an in-memory service worker stub.

## Limits and next steps

- This is a simulator, not a real inbound server: Chrome extensions cannot
  receive arbitrary internet requests. For real webhooks, run a local server (or
  a hosted endpoint) and paste it into the extension.
- No TLS verification, signature validation or retry/backoff logic yet.
- No persistence across browser updates beyond chrome.storage, and no export.
- Upgrade path: JSONPath/filter rules, signature verification, retry with
  attempts, export/import JSON, and a live "tail" of simulated bursts.
