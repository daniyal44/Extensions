# Pomo - Focus Timer

Chrome extension (Manifest V3) with a popup pomodoro timer: focus/break sessions,
alarms, desktop notifications and a session counter. Fully local, no accounts.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #16).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Click the Pomo toolbar icon.
5. Click **Start** to run the current phase, **Pause** to freeze, **Reset** to
   restart the current phase. Open the popup again any time to see the live
   countdown.

## How it works

- Phases: Focus (default 25 min) -> Break (5 min), and every 4th focus session a
  Long break (15 min). Settings can change durations, the long-break interval and
  whether the next phase starts automatically.
- The service worker owns the timer (`endsAt`) and arms a Chrome alarm when a
  phase starts. On the alarm it completes the phase, increments counters, sends a
  notification and either starts the next phase (if auto-start is on) or leaves
  the new phase paused and waiting for Start.
- The popup polls the state every second and renders the remaining time from
  `endsAt` (so it stays correct even if the popup was closed while running).
- Settings are normalized on save (1-180 min work, 1-60 min breaks, interval
  2-10) and a fresh work timer is loaded when you change the work duration.

## Data

```js
{
  settings: { workMs, breakMs, longBreakMs, longBreakInterval, autoStartBreak, autoStartWork },
  phase: 'work' | 'break' | 'longBreak',
  running, endsAt, remainingMs, sessions, completedFocus
}
```

Stored under the `pomo` key in `chrome.storage.local`.

## Permissions

- `storage` - timer state and settings.
- `alarms` - session-end alarm.
- `notifications` - phase-complete notification.

No network, no analytics.

## Tests

```sh
npm install
npm test
```

15 tests: defaults/durations, settings merging and clamping, time formatting,
remaining-time computation, work-to-break transitions, long break every 4 sessions,
auto-start of the next work phase, state defaults; background start/pause/reset,
completion (notification, counters, no auto-start) and auto-start with an alarm;
and popup rendering/start plus settings persistence.

## Limits and next steps

- Chrome alarms have a minimum granularity (about a minute), so very short custom
  durations may fire a minute late.
- No sound, no platform widget, no per-day history (the counter is cumulative).
- Pause/reset do not reset session counters; they only affect the current phase.
- Upgrade path: daily/weekly stats, task label per session, keyboard shortcuts,
  and a full-page/options mode.
