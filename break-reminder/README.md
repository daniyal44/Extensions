# Break Reminder / Eye Care Notifier (RestfulEyes)

Chrome extension (Manifest V3) that configurable screen-break timer with notifications, snooze and optional overlay.

## Status

Scaffold created. Implementation is defined by [`MASTER_PROMPT.md`](MASTER_PROMPT.md);
source files (`background.js`, `popup.html`, `popup.js`, content scripts) are generated
from that prompt before the extension is loaded.

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Pin the extension and use it.

## Permissions used

"alarms", "notifications", "storage"

Host matches (if any):

  (none required)

## Files

- `manifest.json` - MV3 manifest (permissions and entry points)
- `MASTER_PROMPT.md` - full build specification (user stories, UX, architecture,
  data model, error handling, accessibility, tests, definition of done)
- `README.md` - this file

## Version

0.1.0 (scaffold)
