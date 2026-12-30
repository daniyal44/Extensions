# Extensions

A collection of browser extensions (Manifest V3) for Chrome and Edge, built
locally and loaded unpacked. Most extension folders are complete: `manifest.json`,
logic/content/background/popup or dashboard code, a README, and a jsdom test suite
that runs with `npm test` (no real Chrome instance required in this environment).

## Built and tested extensions

| # | Extension | Folder | Version | Tests | What it does |
| --- | --- | --- | --- | --- | --- |
| 1 | WebTasker | [project-manager-overlay](project-manager-overlay/) | 1.0.0 | 15 | In-page task overlay with projects, tags, due dates and priorities. |
| 2 | SmartSchedule | [ai-task-scheduler](ai-task-scheduler/) | 1.0.0 | 22 | AI-style daily planner (demo mode) with tasks, deadlines and scheduling. |
| 3 | CallRecap | [meeting-summarizer](meeting-summarizer/) | 1.0.0 | 11 | Meeting transcript summarizer with local demo mode. |
| 4 | PageNotes | [quick-notes-todo](quick-notes-todo/) | 1.0.0 | 11 | Contextual side-panel notes and todos per domain. |
| 5 | TabKeeper | [tab-reminder-session](tab-reminder-session/) | 1.0.0 | 14 | Idle-tab reminders, bookmarks and named sessions. |
| 6 | WishCollector | [wishlist-collector](wishlist-collector/) | 1.0.0 | 16 | Collects products (JSON-LD/Open Graph) into lists. |
| 7 | PriceScout | [price-comparator](price-comparator/) | 1.0.0 | 13 | Compares demo prices across retailers and tracks targets. |
| 8 | ReviewGuard | [review-trust-score](review-trust-score/) | 1.0.0 | 13 | Scores review trust (duplicates, bursts, ratings, verification). |
| 9 | HoverConvert | [currency-hover](currency-hover/) | 1.0.0 | 15 | Hover tooltip currency conversion with daily rate updates. |
| 10 | SubTrack | [subscription-tracker](subscription-tracker/) | 1.0.0 | 14 | Recurring payment tracker with reminders and due-date rollover. |
| 11 | PostGenie | [social-post-drafter](social-post-drafter/) | 1.0.0 | 14 | Rewrites LinkedIn/X/Facebook drafts (modes) with demo or AI key. |
| 12 | ShortIdea | [youtube-shorts-ideas](youtube-shorts-ideas/) | 1.0.0 | 12 | Generates Shorts ideas from channel/video titles, cached per channel. |
| 13 | ThreadPeek | [email-summarizer](email-summarizer/) | 1.0.0 | 15 | Gmail/Outlook thread summarization (local extractive or AI key). |
| 14 | RepoDash | [github-repo-dashboard](github-repo-dashboard/) | 1.0.0 | 14 | GitHub repo dashboard with stars, issues, staleness and demo fallback. |
| 15 | HookRelay | [webhook-relay](webhook-relay/) | 1.0.0 | 16 | Local webhook event log with filters, replay and inspection. |
| 16 | Pomo | [pomodoro-timer](pomodoro-timer/) | 1.0.0 | 15 | Pomodoro timer with alarms, notifications and session counts. |
| 17 | MdPreview | [markdown-preview](markdown-preview/) | 1.0.0 | 13 | Live Markdown preview with tables, code and safe links, HTML export. |
| 18 | Ruler & Color | [screen-ruler-color](screen-ruler-color/) | 1.0.0 | 14 | Pixel ruler and element color sampler with history. |
| 19 | TabSweep | [tab-manager-cleaner](tab-manager-cleaner/) | 1.0.0 | 14 | List/filter/sort tabs and close duplicates, others, right-of-active, or filtered. |
| 20 | Reader Mode | [reader-mode](reader-mode/) | 1.0.0 | 11 | Extracts article text into a clean, themed reading overlay. |
| 21 | Solar Calculator | [Solar%20Panel%20Calculator](Solar%20Panel%20Calculator/) | 1.0.0 | 9 | Sizes a solar system from bill or units: panels, production, savings, payback. |

Also in the repo:

- [Contact Scraper Pro](Scraper/) (v1.4.0) - lead extraction with CSV/Excel/Word/PDF export; has a test runner (`npm test`, 1 test).
- [Page Translator](Page%20translate%20extention/) (v1.3.1) - page translation with restore/voice/auto-translate.
- [Ahrefs SEO Quick Checker](ahrefs-traffic-backlink-checker/) (v2.0.2) - traffic/backlink data for search results.

## Scaffolds (no code yet)

These folders have a Manifest V3 manifest, README and `MASTER_PROMPT.md` only
(version 0.1.0). They are defined but not implemented:

| Folder | Extension |
| --- | --- |
| [break-reminder](break-reminder/) | RestfulEyes - break/eye-care reminders |
| [citation-generator](citation-generator/) | CiteMate - APA/MLA/Chicago citations |
| [content-idea-generator](content-idea-generator/) | IdeaSpark - page-based content ideas |
| [habit-tracker](habit-tracker/) | HabitHive - habit streaks and check-ins |
| [language-assistant](language-assistant/) | LinguaAid - translation + flashcards |
| [pdf-annotator](pdf-annotator/) | PDFHighlighter - PDF annotations |
| [speed-reading](speed-reading/) | ReadFlow - RSVP speed reading |

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select an extension folder (it must contain
   `manifest.json` at its root).
4. Pin the extension and use it.

Each built extension is self-contained; assets are in the folder, and `node_modules`
is not required to load an extension (it is only needed to run its tests).

## Develop and test

```sh
cd <extension-folder>
npm install
npm test
```

- Tests use `node --test` with jsdom and stubbed `chrome.*` APIs; real Chrome
  extension loading is not available in this environment, so UI/behavior checks
  are DOM-based.
- `node --check <file>.js` catches syntax errors; `manifest.json` must be valid
  JSON and every file it references must exist.
- AI-dependent extensions run in local demo mode by default (no key, no network).
  API keys are entered in the extension options and stored in `chrome.storage.local`
  in the browser; no keys or credentials are committed here.

## Push helper

Double-click `github.bat` in the repo root: it pushes the current branch to
`origin` and sets the upstream if missing. If GitHub asks for credentials, use
your GitHub username and a personal access token with repo access as the password
(or run `git config --global credential.helper manager` once to sign in through
Windows Credential Manager). Commit your changes first - the script pushes, it
does not commit uncommitted edits.

## Repository layout

- `github.bat` - double-click helper that pushes the current branch to GitHub.
- `<extension>/` - one extension per folder (manifest at root).
- `_MASTER_SKILL/extension-development-skill.md` - shared Manifest V3 build skill.
- `Chrome_Extension_Market_Research_and_Master_Skill.md` - research/prompt pack.
- `MASTER_PROMPT.md` (inside each folder) - the full build specification for that
  extension, used when generating its source and tests.
