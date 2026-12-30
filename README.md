# Extensions

A collection of browser extensions (Manifest V3) for Chrome and Edge.

## Extensions

| Extension | Version | What it does |
| --- | --- | --- |
| [Ahrefs SEO Quick Checker](ahrefs-traffic-backlink-checker/) | 2.0.2 | Shows traffic and backlink data for Google search results without leaving the page. |
| [Page Translator](Page%20translate%20extention/) | 1.3.1 | Detects the language of a page and translates it in one click, with restore, voice, and auto-translate options. |
| [Contact Scraper Pro](Scraper/) | 1.4.0 | Extracts leads from the current page or batches website URLs and Google Maps (Places API), dedupes/stores them, and exports CSV, Excel, Word or PDF. |

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select one of the extension folders above.
4. Pin the extension from the toolbar and use it.

Each folder is a complete extension and contains its own `manifest.json` at the root.

## Extension prompt pack (20 ideas)

`_MASTER_SKILL/extension-development-skill.md` is the shared Manifest V3 build skill.
Each folder below holds a `MASTER_PROMPT.md` (full build spec), a `README.md` and a
minimal `manifest.json` (0.1.0 scaffold; WebTasker and SmartSchedule are implemented
and tested - see their READMEs). Source files are generated from the prompt when an
extension is built.

| Folder | Extension |
| --- | --- |
| [project-manager-overlay](project-manager-overlay/) | WebTasker - in-page task overlay |
| [ai-task-scheduler](ai-task-scheduler/) | SmartSchedule - AI daily planner |
| [meeting-summarizer](meeting-summarizer/) | CallRecap - meeting summary |
| [quick-notes-todo](quick-notes-todo/) | PageNotes - contextual notes |
| [tab-reminder-session](tab-reminder-session/) | TabKeeper - idle tabs and sessions |
| [wishlist-collector](wishlist-collector/) | WishCollector - cross-site wishlist |
| [price-comparator](price-comparator/) | PriceScout - cross-retail prices |
| [review-trust-score](review-trust-score/) | ReviewGuard - review trust score |
| [currency-hover](currency-hover/) | HoverConvert - hover currency conversion |
| [subscription-tracker](subscription-tracker/) | SubTrack - recurring payments |
| [social-post-drafter](social-post-drafter/) | PostGenie - AI social posts |
| [youtube-shorts-ideas](youtube-shorts-ideas/) | ShortIdea - Shorts ideas |
| [email-summarizer](email-summarizer/) | ThreadPeek - email thread summary |
| [content-idea-generator](content-idea-generator/) | IdeaSpark - page-based ideas |
| [habit-tracker](habit-tracker/) | HabitHive - habit streaks |
| [break-reminder](break-reminder/) | RestfulEyes - break reminders |
| [language-assistant](language-assistant/) | LinguaAid - translation + flashcards |
| [speed-reading](speed-reading/) | ReadFlow - RSVP reading |
| [pdf-annotator](pdf-annotator/) | PDFHighlighter - PDF annotations |
| [citation-generator](citation-generator/) | CiteMate - APA/MLA/Chicago citations |