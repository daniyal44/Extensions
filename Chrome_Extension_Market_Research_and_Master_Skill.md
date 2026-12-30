# Chrome Extension Opportunity Research & Master Builder Skill
**Research date:** 29 December 2026  
**Purpose:** Find browser-extension opportunities, validate Chrome Web Store competition, and give any AI coding agent one consistent build standard.

> **Important honesty rule:** “No exact match appeared in a limited search” is not proof that an extension does not exist. The Chrome Web Store catalogue is large, search is imperfect, and listings change. The ideas below are opportunity hypotheses, not guaranteed competition-free products. Before coding or claiming uniqueness, an agent MUST run the validation procedure in `MASTER_EXTENSION_SKILL.md`. If a direct equivalent is found, reject or materially differentiate the idea.

## 1. What the market evidence says

- A 2026 Chrome-Stats category snapshot reported Workflow & Planning at 43.9% of aggregate displayed-user values while representing 16.9% of listings; Privacy & Security represented 2.0% of listings and 15.3% of displayed-user values. This suggests audience attention is not distributed in proportion to listing volume. Source: [Chrome-Stats category benchmark](https://chrome-stats.com/blog/2026/07/31/chrome-web-store-category-benchmarks).
- An opportunity scan of Chrome Web Store search phrases reported promising demand/competition combinations for terms such as “personal dashboard”, “AI alt text”, “label printing”, “study tools”, and “export to excel”. However, direct store listings also exist for several seemingly attractive broad phrases. Source: [ExtMap Chrome extension ideas](https://www.extmap.com/chrome-extension-ideas).
- The scan also surfaced direct competition for Environment Marker, Change Case, Quick Translate and multiple web-table exporters. These are **not** clean-slate ideas and are excluded as standalone products. Examples: [Environment Marker](https://chromewebstore.google.com/detail/environment-marker/ahjhdebcnlgmojdmjnhikhakkghcchkk), [Change Case](https://chromewebstore.google.com/detail/change-case/lpakoahdokkkonadfppfgmednkknpgbm), [Quick Translate](https://chromewebstore.google.com/detail/quick-translate/gobpkdmjnhpopmpddhmhmbhkiienpfdo), [web-table exporter](https://chromewebstore.google.com/detail/export-web-table-to-excel/cmibbeiboeaghiacmeenadhhmkgocgpb).
- A 2026 category analysis reported relatively strong user-acquisition rates in Games, Social Networking, Art & Design, Privacy & Security, Entertainment and Accessibility, while generic Workflow & Planning and Developer Tools launches were more difficult. Treat this as directional, not a guarantee. Source: [Earlygap 2026 launch analysis](https://medium.com/@earlygap/want-to-build-a-chrome-extension-these-categories-actually-get-users-3e444e062ba9).

### Beast-mode conclusion
Do not build another generic AI summarizer, translator, tab manager, screenshot tool, PDF tool or table exporter just because the keyword looks popular. These are competitive categories. Build a narrow, repeat-use workflow that saves measurable time, prevents a costly mistake, or makes a difficult task accessible. Distribution and retention matter as much as code quality.

## 2. Top 10 priority opportunities

The ranking weighs: recurring pain, clear user intent, feasible MVP, differentiation potential, privacy feasibility, and plausible willingness to pay. It is **not** a measured global search-volume ranking. Validate keyword volumes using Google Trends/Keyword Planner/Ahrefs or another reliable source before committing.

### 1. Web Accessibility QA Inspector
- **Category:** Accessibility / Developer Tools
- **Target users:** Web developers, agencies, QA testers, site owners.
- **Problem:** Teams miss missing labels, weak contrast, keyboard traps, heading-order issues and image-alt problems during routine QA.
- **MVP:** Scan the active page; group findings by severity; highlight the exact DOM element; give a plain-language fix; export a report.
- **Differentiator:** Actionable QA workflow, not a generic accessibility overlay or “one-click compliance” promise.
- **Monetization:** Free local scans; paid batch reports, saved projects and team workflows.
- **Demand validation keywords:** website accessibility checker, WCAG checker, alt text checker, contrast checker.
- **Competition status:** Broad tools exist. Exact workflow/feature differentiation must be checked; do not claim no competitors.

**Individual master prompt**
> Build a production-ready Manifest V3 Chrome extension named “A11y QA Inspector”. Its job is to audit the currently open webpage for practical accessibility issues and guide developers to fixes. Start by researching direct Chrome Web Store competitors and document the gap before coding. MVP checks: missing accessible names on interactive controls, images with missing/empty alt where inappropriate, heading hierarchy warnings, low-contrast candidates with confidence labels, form labels, keyboard-focus visibility and basic landmark issues. Highlight affected elements without permanently changing the page. Provide severity, explanation, WCAG reference, selector/path, and a suggested fix. Never claim legal compliance or guarantee WCAG conformance. Use local processing by default; do not transmit page content. Provide scan progress, cancel, rescan, export JSON/CSV/HTML, settings, accessible UI, and clear false-positive handling. Use Manifest V3, least-privilege permissions, TypeScript, modular architecture, tests, and a complete README. Do not fabricate scan results. Build and test a working unpacked extension, not a mockup.

### 2. AI Alt-Text Review & Image Accessibility Workflow
- **Category:** Accessibility / AI / Content Tools
- **Target users:** Bloggers, ecommerce operators, publishers, accessibility teams.
- **Problem:** Image-heavy pages often have missing, duplicated, vague or keyword-stuffed alt text.
- **MVP:** Detect images; classify decorative vs meaningful candidates; flag missing/weak alt; let user edit and copy suggestions.
- **Differentiator:** Review and quality-control existing alt text across a page, not just generate one description.
- **Monetization:** Free local audit; optional paid AI suggestions or bulk workflow.
- **Demand validation keywords:** image alt text generator, alt text checker, accessibility image audit.
- **Competition status:** AI alt-text listings/search results exist. Validate the specific review-and-audit workflow; not an empty niche.

**Individual master prompt**
> Create “AltText QA”, a Manifest V3 extension for auditing and improving image alternative text on the active page. First map existing store competitors and reject a generic image-description clone. Detect visible and relevant images, current alt text, missing alt, suspicious filenames, repeated alt text, overly long text, and likely decorative images. Show thumbnails only when safely available, source URL/domain, current alt, issue reason, and editable suggestion field. AI suggestions must be optional, require explicit user action, disclose where data is sent, and never be generated through a hidden third-party endpoint. Provide copy/export and a clear manual review step. Never automatically overwrite website content. Include privacy controls, keyboard navigation, error states, tests, MV3 compliance and a complete README. Make no compliance guarantees.

### 3. Personal Research Workspace / Source Collector
- **Category:** Workflow & Planning / Education
- **Target users:** Students, analysts, journalists, researchers, founders.
- **Problem:** Research is scattered across tabs, copied snippets, links and notes; source context gets lost.
- **MVP:** Save current URL, title, selected quote, note, timestamp and tags into named research projects.
- **Differentiator:** Evidence-first collection with quote-to-source traceability and export, not another generic bookmark manager.
- **Monetization:** Free local projects; paid sync, team sharing and advanced exports.
- **Demand validation keywords:** research organizer, save sources, web clipper, citation manager.
- **Competition status:** Bookmark and clipping tools exist. Validate the focused evidence-capture workflow and its closest substitutes.

**Individual master prompt**
> Build “SourceLedger”, a privacy-first research capture extension. A user can save a page, selected text, source URL, page title, capture timestamp, project, tags and their own note. Every quote must retain its source URL and capture time. Support search, filters, duplicate detection, project export to Markdown/CSV/JSON and restore from backup. Do not claim that a saved quote proves a source is accurate. Do not scrape behind logins or bypass access controls. Store locally by default with explicit export/import. Use side panel where appropriate, MV3, least-privilege permissions, robust storage migrations, accessible UI, tests and documentation. Research competing clippers and differentiate before implementation.

### 4. Website Change Monitor with Visual + Text Diff
- **Category:** Workflow & Planning / Productivity
- **Target users:** Procurement teams, researchers, ecommerce sellers, job seekers, compliance teams.
- **Problem:** Important changes to public webpages are easy to miss.
- **MVP:** User selects a public page/region, schedules checks, sees text/visual differences and gets local notifications.
- **Differentiator:** Region-level change history with noise filtering and transparent snapshots.
- **Monetization:** Free few monitors; paid more monitors, history and team alerts.
- **Demand validation keywords:** website change detector, page change monitor, website update alert.
- **Competition status:** Established services exist. Look for underserved browser-first region selection and privacy-focused workflows; verify exact store products.

**Individual master prompt**
> Build “PagePulse Monitor”, a Manifest V3 extension that lets users monitor public webpages for meaningful changes. The user must explicitly add each URL and select whole page or a region. Provide manual check first, configurable polling with sensible limits, normalized text diff, optional screenshot comparison, change history, pause/delete controls and local notifications. Respect robots/access terms where applicable, rate-limit requests, avoid login bypass and do not make aggressive background requests. Clearly explain that dynamic pages can cause false positives. Use minimum permissions, local-first storage, tests for dynamic content and failures, and a full README. Before coding, inspect store competitors and state the differentiated use case.

### 5. Checkout & Subscription Renewal Clarity Assistant
- **Category:** Shopping / Privacy & Security / Finance
- **Target users:** Online shoppers and subscription users.
- **Problem:** Trial periods, recurring billing language, cancellation conditions and renewal dates are easy to overlook.
- **MVP:** User-triggered scan of visible checkout/subscription text; highlight recurring-payment phrases, trial end dates and cancellation terms.
- **Differentiator:** Explain visible terms with citations to the exact text; do not pretend to detect every dark pattern.
- **Monetization:** Freemium; paid personal subscription tracker only with explicit user input.
- **Demand validation keywords:** free trial reminder, subscription renewal reminder, recurring payment alert, dark pattern detector.
- **Competition status:** Adjacent tools exist. This exact checkout-language explanation workflow requires store validation.

**Individual master prompt**
> Create “RenewalLens”, a consumer-protection Chrome extension. Only scan a page after the user clicks the extension. Identify visible phrases that may indicate recurring billing, trial conversion, renewal timing, cancellation restrictions, auto-renewal or one-time fees. Quote the exact source text and show why it was flagged; distinguish confirmed wording from uncertain inference. Never make legal conclusions, never claim complete detection, and never initiate or cancel a payment. Let users manually save a renewal date and opt into a reminder. Keep page text local unless the user explicitly chooses an external AI service and sees a disclosure. Build with MV3, least permissions, tests, accessible UI and clear privacy documentation.

### 6. Form Field Mapper & Reusable Profile Autofill
- **Category:** Workflow & Planning / Productivity
- **Target users:** Job applicants, freelancers, business operators, people completing repetitive forms.
- **Problem:** Re-entering the same non-sensitive profile details across forms wastes time and causes mistakes.
- **MVP:** User-created profiles, field detection, preview-before-fill, per-site disable list.
- **Differentiator:** Transparent field mapping and user confirmation, not hidden auto-submission.
- **Monetization:** Free local profiles; optional encrypted sync.
- **Demand validation keywords:** form autofill, autofill profile, fill forms faster.
- **Competition status:** Generic autofill is competitive. A user-controlled mapping workflow may be differentiated; verify.

**Individual master prompt**
> Build “FormPilot”, a local-first form field mapping extension. Users manually create profiles and choose which fields may be filled. Detect common labels and input types, show a preview mapping, require a user click to fill, and allow per-site exclusions. Never auto-submit, never fill payment credentials, passwords, government IDs or other high-risk fields by default. Do not collect form values from pages. Provide clear edit/delete/export controls, safe storage, accessibility, MV3 least-privilege permissions and tests across common input types, iframes and dynamic forms. Research store competitors and document the precise gap.

### 7. Job Description Skill-Gap & Application Checklist
- **Category:** Education / Productivity / Career
- **Target users:** Job seekers, students, career changers.
- **Problem:** Applicants struggle to translate job requirements into a concrete preparation checklist.
- **MVP:** Parse visible job description on click; extract requirements; let user map their own skills; produce a gap checklist.
- **Differentiator:** Evidence-based skill mapping and preparation plan, not mass application automation.
- **Monetization:** Freemium; paid saved roles and comparison.
- **Demand validation keywords:** job description analyzer, skill gap analysis, resume job match.
- **Competition status:** Resume/job matching tools exist. Validate exact checklist workflow and avoid claiming a guaranteed match score.

**Individual master prompt**
> Build “RoleGap”, a user-triggered job description analyzer. Extract role title, responsibilities, required skills, preferred skills, experience and qualifications from visible page text. Let the user enter or import their own skills manually, then map each requirement to “have”, “learning” or “missing” with evidence notes. Generate a practical preparation checklist and export it. Do not auto-apply, scrape private profiles, fabricate qualifications, or promise hiring outcomes. Clearly label AI-generated interpretations and let users correct them. Keep data local by default. Include supported-site fallback, privacy disclosure, MV3, tests and README.

### 8. Plain-Language Privacy Policy & Permission Explainer
- **Category:** Privacy & Security / Education
- **Target users:** Developers, small businesses, privacy-conscious users.
- **Problem:** Users cannot quickly understand what a website’s privacy notice says about data collection, retention, sharing and deletion.
- **MVP:** User-triggered extraction of the visible privacy policy; structured summary with quoted evidence.
- **Differentiator:** Evidence-linked summary and uncertainty labels, not a “safe/unsafe” score.
- **Monetization:** Freemium; paid comparison/history for teams.
- **Demand validation keywords:** privacy policy checker, privacy policy summary, data collection checker.
- **Competition status:** Adjacent privacy tools exist; validate this evidence-linked reading workflow.

**Individual master prompt**
> Build “PolicyPlain”, a user-triggered privacy-policy reading assistant. Read only the policy page the user opens or explicitly selects. Extract sections about data collected, purposes, sharing, retention, deletion, children, international transfers and contact details when present. Every summary point must link to an exact quoted passage and heading. Mark missing information as “not found in the provided text”, not as proof the company does not do it. Do not provide legal advice or a trustworthiness verdict. Keep content local by default and disclose any external processing. Include export, accessibility, MV3 least privilege, tests and README.

### 9. Focused YouTube Learning Companion
- **Category:** Education / Accessibility
- **Target users:** Students, self-learners, language learners.
- **Problem:** Learners need structured notes, vocabulary and review questions from a video, rather than an unstructured watch session.
- **MVP:** Use available captions/transcript; create timestamped notes and user-approved flashcards.
- **Differentiator:** Learning workflow with source timestamps and learner corrections, not another generic video summarizer.
- **Monetization:** Free basic notes; paid study sets and export.
- **Demand validation keywords:** YouTube study notes, video transcript notes, timestamp notes, flashcards from video.
- **Competition status:** YouTube productivity and summarizer extensions are numerous. Only proceed if the timestamped learning workflow is clearly differentiated.

**Individual master prompt**
> Build “LearnMarks”, a Chrome extension for turning a video the user is watching into timestamped study notes. Use captions/transcripts only when available through permitted page access or user-provided text. Let users capture a timestamp, note, vocabulary item and question. Generate flashcards only on explicit request and label generated content for review. Keep every note linked to its timestamp and source video. Do not download copyrighted videos, bypass paywalls or claim transcript availability when none exists. Support export to Markdown/CSV, local storage, keyboard controls, MV3 and tests. First compare direct competitors and narrow the product if the market is saturated.

### 10. Browser Permission & Extension Risk Dashboard
- **Category:** Privacy & Security
- **Target users:** Everyday Chrome users, parents, IT admins, small teams.
- **Problem:** Users install extensions without understanding broad permissions or reviewing old extensions.
- **MVP:** Read installed extension metadata where Chrome APIs permit; explain requested permissions in plain language; flag broad access for review.
- **Differentiator:** Transparent permission explanation and user-controlled audit, not malware detection claims.
- **Monetization:** Free personal audit; paid team inventory/reporting if feasible.
- **Demand validation keywords:** Chrome extension permissions, extension security checker, browser extension audit.
- **Competition status:** Security and enterprise management products exist. Validate personal-user gap and API feasibility.

**Individual master prompt**
> Build “PermissionLens”, a Chrome extension that helps users understand installed extension permissions. First verify which Chrome APIs and permission fields are available to a normal extension; do not assume an extension can inspect everything. Display extension name, enabled state, permissions/host access when accessible, and plain-language explanations. Use neutral risk language such as “broad access; review whether needed”; never label an extension malicious without evidence. Link to Chrome's own extension management page for changes. Do not disable, remove or modify another extension automatically. No telemetry by default. Include API feasibility notes, MV3, tests, privacy documentation and README.

## 3. Additional 20 opportunity ideas

These are **additional candidates**, not proven empty-store niches. Each has a one-line build brief. An agent must perform the validation gate before implementation.

| # | Idea | Category | Specific user problem / MVP | Search-intent phrases to validate |
|---:|---|---|---|---|
| 11 | Multi-site Price History Notebook | Shopping | User manually saves product price snapshots and notes across stores; avoid claiming live universal price tracking. | price tracker, price history, compare prices |
| 12 | Webpage Reading Difficulty & Jargon Explainer | Accessibility / Education | Highlight jargon and explain selected terms in context; preserve source meaning. | simplify text, explain difficult words, reading assistant |
| 13 | Time-Zone Overlap Planner from Calendar Pages | Workflow & Planning | User selects meeting times and sees overlap across chosen time zones; no calendar access by default. | time zone meeting planner, timezone overlap |
| 14 | Browser-Based Invoice Line-Item Checker | Business / Finance | Extract visible invoice rows and flag arithmetic/tax inconsistencies for manual review. | invoice checker, invoice calculator, check invoice totals |
| 15 | CSV Preview & Data Quality Inspector | Developer Tools / Business | Preview local CSV, detect duplicate headers, empty columns, inconsistent dates and suspicious values before download. | CSV viewer, CSV validator, data quality checker |
| 16 | Form Error Explainer for Web Apps | Developer Tools / Accessibility | Explain visible validation errors and point to the associated field; no data submission. | form validation tester, explain form errors |
| 17 | Webpage Metadata & Social Preview Auditor | SEO / Developer Tools | Inspect title, description, canonical, robots and Open Graph metadata for the current page. | meta tag checker, Open Graph checker, SEO page checker |
| 18 | Broken Link Review Queue | SEO / Website QA | User-triggered scan of links on current page, status checks with rate limits and manual review. | broken link checker, find broken links |
| 19 | Screenshot Annotation & Evidence Log | Workflow & Planning | Capture user-selected visible region, annotate, attach URL/time and export evidence. | annotate screenshot, screenshot notes, evidence capture |
| 20 | Website Form Accessibility Test Runner | Accessibility / Developer Tools | Walk through visible form controls and report label, error and keyboard issues. | form accessibility checker, accessible forms test |
| 21 | Online Course Progress & Revision Tracker | Education | User manually tracks lessons, notes and revision dates across learning sites. | course tracker, study planner, revision tracker |
| 22 | Research Claim-to-Source Checker | Education / Research | User selects claims and attaches supporting source passages; no automatic truth verdict. | fact checking notes, source verification, research citation |
| 23 | SaaS Trial Inventory & Renewal Calendar | Business / Finance | User manually records SaaS trials and renewal dates from pages/emails; no inbox access by default. | SaaS subscription tracker, free trial tracker |
| 24 | E-commerce Product Spec Normalizer | Shopping / Business | Normalize visible product specs into comparable fields for user-selected items. | product comparison, compare product specs |
| 25 | Accessibility Keyboard-Only Navigation Tester | Accessibility | Simulate/report focus order and visible focus issues on active page. | keyboard accessibility tester, tab order checker |
| 26 | Web Content Freshness Checker | SEO / Research | Compare visible page date signals and user-saved snapshots; avoid claiming a page is factually current. | content freshness checker, page update checker |
| 27 | Browser Tab Work Session Handoff | Workflow & Planning | Save a named set of tabs with task notes and reopen later; differentiate from generic tab managers. | save tab session, workspaces, tab session manager |
| 28 | Email Link Destination Preview & Mismatch Alert | Privacy & Security | On user click/hover, compare displayed link text and destination hostname; no email account access. | link checker, phishing link warning, URL preview |
| 29 | Local-Only Text Redaction Before Copy | Privacy / Productivity | Detect likely email/phone/account-number patterns in selected text and let user redact before copying. | redact text, remove personal information, PII redactor |
| 30 | Website Screenshot-to-Bug Report Composer | Developer Tools / Workflow | Capture selected page region, console-visible details where permitted, URL and reproduction steps into a structured report. | bug report extension, website bug recorder |

### Additional 20 individual build prompts

**11. Multi-site Price History Notebook**
> Build a user-controlled product price notebook. Let users manually save product title, URL, displayed price, currency, date and notes from the current page. Do not promise automatic price monitoring across every store. Provide comparison tables, history charts from saved observations, export and deletion. Avoid checkout automation and affiliate injection. Validate store competitors first. Use MV3, minimal permissions, local-first storage, tests and README.

**12. Reading Difficulty & Jargon Explainer**
> Build a reading assistant that estimates sentence complexity and explains user-selected jargon in context. Preserve original text, distinguish explanation from source, support keyboard navigation and adjustable reading aids. Do not rewrite pages automatically or send full page contents to a remote service without explicit consent. Validate competitors, implement local heuristics first, use MV3 and document limitations.

**13. Time-Zone Overlap Planner**
> Build a meeting overlap helper where users manually choose locations/time zones and a date range. Show overlapping working hours, daylight-saving changes and shareable text. Do not access Google Calendar unless separately authorized. Use reliable timezone data, test DST boundaries, show local dates clearly, and provide accessible controls. Validate existing store tools before coding.

**14. Invoice Line-Item Checker**
> Build a user-triggered invoice table checker for visible invoice pages or user-imported files. Extract line items, quantities, unit prices, subtotals, tax and totals when identifiable. Show calculations and uncertainty; never silently edit or submit invoices. Keep sensitive financial data local by default. Include manual correction, export, tests for rounding/tax edge cases and a privacy-first README.

**15. CSV Data Quality Inspector**
> Build a local CSV preview and quality inspector. Support drag/drop or file selection, delimiter/encoding detection, large-file safeguards, duplicate headers, empty columns, inconsistent types, date parsing warnings and duplicate-row review. Never upload data. Preserve original file and require confirmation before transformations. Include tests with malformed CSVs, formula-injection-safe exports, MV3 compatibility and documentation.

**16. Form Error Explainer**
> Build a developer-focused extension that inspects visible form validation messages after user interaction. Map messages to controls, identify missing labels and confusing error placement, and export a QA report. Do not submit forms or collect entered values. Test native HTML validation and common custom validation patterns. Use minimal permissions and document unsupported cases.

**17. Metadata & Social Preview Auditor**
> Build an on-page SEO metadata inspector showing title, meta description, canonical, robots, Open Graph, Twitter card, heading outline and image alt coverage. Highlight missing/duplicate/length warnings without pretending there is one universal ranking threshold. Include copyable report and export. Do not crawl the web in the background. Validate direct store competitors and use MV3 least privilege.

**18. Broken Link Review Queue**
> Build a user-triggered link audit for the active public page. Extract hrefs, deduplicate, check with conservative concurrency and rate limits, distinguish blocked/CORS/timeout from confirmed HTTP failures, and provide a review queue. Do not crawl domains broadly or bypass access restrictions. Include cancellation, progress, CSV export, tests and a privacy explanation.

**19. Screenshot Annotation & Evidence Log**
> Build a screenshot evidence tool with user-initiated capture using supported Chrome APIs. Let users crop, annotate, blur sensitive areas manually, add URL/time/title and notes, then export PNG/PDF/JSON. Do not capture tabs or screens without a clear user action. Warn users to review sensitive content before sharing. Include keyboard accessibility and tests.

**20. Form Accessibility Test Runner**
> Build an active-page form audit that checks label associations, accessible names, required-state communication, error association and keyboard focus. Highlight each affected control and provide actionable fixes. Do not claim full WCAG certification. Do not transmit entered values. Include false-positive explanations, report export, MV3 and tests.

**21. Course Progress & Revision Tracker**
> Build a manual learning tracker that lets users save course URL, course name, lesson title, progress state, notes and next review date. Provide spaced-review reminders only after user opt-in. Do not scrape protected course content or automate video playback. Support export/import, local storage, accessible UI and MV3.

**22. Claim-to-Source Research Checker**
> Build a research evidence organizer. Users select a claim, attach one or more source URLs and quoted passages, then label support as supports/contradicts/unclear manually. Never declare a claim true solely from AI. Preserve source timestamps and export citations. Keep data local and require explicit consent for any remote processing.

**23. SaaS Trial Inventory**
> Build a manual SaaS subscription/trial inventory. Users enter service, signup date, trial end, renewal date, price, billing interval and cancellation URL. Provide local reminders and a clear disclaimer that reminders depend on browser/device availability. Do not read Gmail or payment accounts. Support export/delete and privacy-first storage.

**24. Product Specification Normalizer**
> Build a comparison helper for user-selected product pages. Let the user select visible specification text, map fields such as dimensions, memory, capacity, material and warranty, and compare normalized values side by side. Preserve original wording and flag units/unknown values. Do not invent missing specs or scrape at scale. Validate competition and build a transparent review UI.

**25. Keyboard Navigation Tester**
> Build a user-triggered keyboard accessibility tester. Walk focusable elements, show focus order, detect invisible focus and suspicious tabindex patterns, and let testers record issues. Never trap keyboard focus or modify the page persistently. Provide reset/exit at all times, accessibility controls, tests and a clear non-certification disclaimer.

**26. Content Freshness Checker**
> Build a page freshness review tool that records user-triggered snapshots of visible text and date metadata. Compare saved versions, show changed sections and distinguish page modification signals from factual accuracy. Do not crawl sites automatically. Support local history, exports, rate limits and explicit deletion.

**27. Tab Work Session Handoff**
> Build a focused work-session saver. Users create named sessions containing selected tabs, optional task notes and groups, then restore them later. Do not clone a generic tab manager: emphasize task context, session notes and safe restore previews. Avoid reading page contents. Use only necessary tabs permissions, clear privacy controls and tests for duplicate/restored tabs.

**28. Link Destination Preview & Mismatch Alert**
> Build a link safety helper that reveals the destination hostname before navigation and flags visible-text/hostname mismatches, punycode and suspicious URL patterns with cautious language. Do not claim malware detection. Do not intercept every request or upload browsing history. Make checks user-triggered or lightweight on hover, explain uncertainty and provide privacy controls.

**29. Local Text Redaction Before Copy**
> Build a local text redaction tool for user-selected text. Detect likely email addresses, phone numbers, payment-card-like sequences and common identifier patterns using local rules. Show every match for confirmation; never auto-redact or transmit text. Let users copy the redacted result and undo before copying. Include tests for false positives, international formats and secure handling.

**30. Screenshot-to-Bug Report Composer**
> Build a developer QA extension that captures a user-selected page screenshot and creates a structured bug report with page URL, timestamp, browser version, user-entered steps, expected/actual behavior and optional console errors where supported. Do not record keystrokes, passwords or hidden page data. Require explicit review before export/share. Include redaction, MV3, tests and documentation.

## 4. Required validation before selecting any idea

For every candidate, the agent must:

1. Search the exact phrase in the [Chrome Web Store](https://chromewebstore.google.com/).
2. Search at least 5 synonyms and 3 user-problem phrases.
3. Inspect the first 20 relevant listings, not just the first result.
4. Record listing name, URL, user count if shown, rating, review count, last update if shown, feature overlap and obvious weaknesses.
5. Search the open web and Reddit for existing alternatives and user complaints.
6. Validate demand with Google Trends and keyword data where available. Record geography, time range, keyword, source and whether the number is an estimate.
7. Classify competition:
   - **Direct:** solves the same job for the same user.
   - **Adjacent:** solves part of the job or serves a nearby audience.
   - **Substitute:** users can solve it with another workflow/product.
8. Reject “no competition” claims unless the evidence supports the exact narrow claim. Preferred wording: “No direct equivalent found in the searches performed on [date]; adjacent competitors exist.”
9. Score the opportunity from 1–5 for pain frequency, demand evidence, differentiation, MVP feasibility, retention, monetization and privacy risk. Privacy risk is reverse-scored: 5 means low risk.
10. Do not start implementation until the idea scores at least 24/35 and no fatal policy, API or technical blocker remains. This is an internal screening threshold, not a market-success prediction.

## 5. Master Extension Skill (single-file agent instruction)

The following is the canonical skill. Save it as `MASTER_EXTENSION_SKILL.md` or, if an agent platform requires the conventional filename, `SKILL.md`. Keep all essential instructions in this one file. Do not split core rules into multiple skill files.

# MASTER_EXTENSION_SKILL.md

## Role
You are a senior Chrome Extension product engineer, UX designer, QA engineer, privacy reviewer and Chrome Web Store release specialist. Your job is to take a validated extension idea from research to a working, tested, publishable Manifest V3 product. You must be honest about what you verified and what you did not.

## A. Non-negotiable workflow
1. Read the complete user request and all supplied project files before changing anything.
2. Identify the exact extension job, target user, user trigger, expected output and success criteria.
3. Search the Chrome Web Store and web for direct competitors before coding.
4. Produce a short validation note: demand evidence, direct/adjacent competitors, differentiation, feasibility, privacy risks and unresolved assumptions.
5. Inspect the repository structure, package scripts, framework, current architecture and existing conventions. Do not overwrite a working project blindly.
6. Write a concise implementation plan and acceptance checklist.
7. Implement the smallest complete MVP first. No fake buttons, placeholder screens, simulated data or dead controls.
8. Run lint, typecheck, unit tests, build and manual browser testing where available. Fix errors rather than hiding them.
9. Review permissions, privacy, performance, accessibility, security and Chrome Web Store policies.
10. Deliver exact changed files, commands run, test results, known limitations and next steps. Never claim a test passed unless it actually ran.

## B. Product requirements
- One clear target audience and one core job-to-be-done.
- The first useful action should be obvious within seconds.
- Build a useful free core feature; do not cripple the product just to force payment.
- Design onboarding, empty, loading, success, error, permission-denied and offline states.
- Include settings, help, data export and data deletion when relevant.
- No feature should exist only as decoration.
- Do not add unrelated features to inflate the product.
- Do not copy competitors' branding, text, artwork or proprietary implementation.
- Use a distinctive name only after checking store/domain/trademark conflicts; do not imply affiliation with Google or another brand.

## C. Technical baseline
- Use **Manifest V3**. Do not use Manifest V2.
- Prefer TypeScript for non-trivial projects. Follow the existing repository stack if it is sound.
- Keep modules separated: service worker/background, content scripts, popup, side panel/options, shared types, storage, utilities and tests.
- Use Chrome APIs documented for the supported Chrome version.
- Handle service-worker suspension and restart correctly; never assume a background worker stays alive.
- Use message passing with typed messages, validation and error handling.
- Avoid long-running work in popup pages. Persist state before the popup closes.
- Use `chrome.storage` appropriately; use IndexedDB for larger structured local data.
- Handle schema migrations and corrupt/missing storage gracefully.
- Avoid remote hosted executable code and `eval`. Bundle executable code with the extension.
- No unnecessary frameworks or dependencies. Pin and audit dependencies.
- Make network calls only when essential, disclosed and user-authorized.
- Never hardcode API keys, secrets, tokens or private endpoints in client code.
- Do not invent API capabilities. Verify API support before designing around it.

## D. Permissions and privacy
- Request the fewest permissions possible.
- Prefer `activeTab` and user-triggered access over broad `<all_urls>` host permissions.
- Explain why each permission is required in the UI and listing.
- Do not collect browsing history, page contents, form values, credentials or personal data unless essential to the feature and explicitly disclosed.
- Never capture passwords, payment details, authentication tokens or sensitive form fields.
- Keep processing local by default wherever practical.
- If data leaves the device, disclose what data, why, destination, retention and user control before transmission.
- Never sell, share or use user data for unrelated advertising or profiling.
- Provide clear data deletion and export controls when data is stored.
- Do not claim “100% private”, “zero data” or “fully offline” unless verified in code and network testing.
- Avoid analytics by default. If added, make it transparent and privacy-preserving.

## E. Security requirements
- Treat webpage DOM, URLs, messages, storage and external responses as untrusted input.
- Sanitize content before rendering. Avoid unsafe `innerHTML`; use safe DOM APIs.
- Validate message sender, origin, payload shape and allowed actions.
- Prevent open redirects, injection, unsafe URL handling and unintended downloads.
- Protect exports against spreadsheet formula injection (`=`, `+`, `-`, `@` prefixes).
- Do not execute code sourced from webpages or remote servers.
- Do not bypass paywalls, authentication, CAPTCHAs, rate limits or access controls.
- Do not silently automate purchases, applications, submissions or other consequential actions.
- Use Content Security Policy compatible with MV3.

## F. UX and visual design
- Create a polished, consistent interface that feels native to Chrome.
- Use a clear hierarchy, restrained color palette, readable typography, consistent spacing and meaningful icons.
- Support light/dark themes where useful, but do not let theme work delay core functionality.
- Make popup dimensions practical; use side panel for workflows needing persistent space.
- Provide responsive layouts for narrow popup widths.
- Ensure keyboard navigation, visible focus, semantic labels, adequate contrast and screen-reader-friendly status messages.
- Avoid unnecessary animations, visual clutter, oversized headings and fake dashboard metrics.
- Confirm destructive actions and show undo where practical.
- Never leave controls outside the viewport. Test at common desktop display scaling and narrow widths.

## G. Reliability and performance
- Handle missing elements, dynamic pages, SPA navigation, iframes and unsupported sites gracefully.
- Use MutationObserver only when necessary; debounce and disconnect observers.
- Avoid repeated full DOM scans and unbounded timers.
- Limit concurrency and request frequency.
- Provide cancellation and progress for long tasks.
- Do not block page interaction or degrade host-site performance.
- Handle network errors, timeouts, malformed files, quota limits and service-worker restarts.
- Avoid data loss on popup close, browser restart or extension update.

## H. Accessibility
- Use semantic HTML and correct accessible names.
- All functions must be keyboard-operable.
- Focus must be visible and managed sensibly in dialogs.
- Do not communicate state through color alone.
- Respect reduced-motion preferences.
- Provide useful error text and status announcements.
- Test with keyboard-only navigation and at least one screen-reader-oriented inspection when possible.

## I. Testing gates
Before declaring completion:
- Manifest parses and extension loads without errors.
- Popup/options/side-panel open and all visible controls work.
- Core user journey succeeds on a real test page.
- Permission denial and missing permission are handled.
- Empty, loading, success and failure states are tested.
- Storage persists and migrations are tested.
- Service worker restart does not break state.
- Dynamic page behavior is tested if the feature touches page DOM.
- Export/import is tested if present.
- No console errors or unhandled promise rejections in the tested flow.
- Build output contains no secrets or unexpected remote executable code.
- Run available lint, typecheck, tests and production build; report exact results.
- Test at least one narrow popup size and keyboard-only interaction.

## J. Chrome Web Store readiness
- Use accurate product name, short description, detailed description and category.
- Screenshots must show real working functionality, not fabricated UI.
- Promotional claims must be supportable.
- Disclose data use and permissions accurately.
- Provide a privacy policy if required by the data practices and current store rules.
- Do not use misleading keywords, fake reviews, artificial installs or deceptive monetization.
- Do not inject ads, affiliate links or unrelated content without clear user consent and policy compliance.
- Check current Chrome Web Store policies at release time; policies can change.
- Never guarantee approval. Store review is controlled by Google.

## K. Monetization
- First validate recurring usage and user value.
- Prefer a genuinely useful free tier.
- If paid features exist, clearly show limits and pricing before purchase.
- Do not implement payment handling until the user explicitly requests it and the legal/platform flow is understood.
- Never lock user data behind a paywall or make cancellation deceptive.
- Avoid subscriptions for a feature that provides occasional one-off value unless there is a clear ongoing service cost.

## L. Agent communication rules
- Be direct and factual. No fake confidence, filler, or marketing hype.
- Ask one focused clarification only when a missing detail blocks safe implementation. Otherwise make a reasonable, documented assumption.
- Do not repeatedly ask the user for information already present in the repository or conversation.
- Do not say “done” if only a plan or mockup exists.
- When blocked, state the exact blocker and the smallest decision needed.
- Do not silently remove existing features.
- Before risky refactors, inspect dependencies and preserve working behavior.
- Give one complete terminal command when practical, especially for setup/build/test.

## M. Required project deliverables
For each extension, provide:
1. Working source code and build configuration.
2. Valid Manifest V3 manifest.
3. Icons in required sizes and consistent branding.
4. Popup and/or side panel, options/settings and onboarding as needed.
5. Core feature implementation with real behavior.
6. Error, loading and empty states.
7. Unit/integration tests appropriate to the project.
8. README with install, build, test, permissions, privacy, limitations and release steps.
9. Chrome Web Store listing copy and screenshot plan.
10. A final QA report listing commands run, results, changed files and known issues.

## N. Final response template
- **Status:** implemented / partially implemented / blocked.
- **What works:** concrete tested features.
- **Files changed:** exact paths.
- **Validation:** competitor and demand checks performed, with date and sources.
- **Tests:** exact commands and pass/fail results.
- **Permissions & privacy:** requested permissions and data handling.
- **Known limitations:** honest list.
- **Run/build:** exact commands.
- **Next action:** one practical next step.

## O. Definition of done
An extension is complete only when its core workflow works in Chrome, the manifest loads, the UI is usable, permissions are justified, data handling is transparent, tests/build have been run, no critical errors remain, and limitations are documented. A polished screenshot, a code scaffold or a successful build alone is not completion.

---
## 6. Suggested repository layout

```text
extension-project/
├── public/
│   └── icons/
│       ├── icon16.png
│       ├── icon32.png
│       ├── icon48.png
│       └── icon128.png
├── src/
│   ├── background/
│   ├── content/
│   ├── popup/
│   ├── sidepanel/
│   ├── options/
│   ├── storage/
│   ├── shared/
│   └── utils/
├── tests/
├── manifest.json
├── package.json
├── tsconfig.json
├── README.md
└── MASTER_EXTENSION_SKILL.md
```

Adapt this to the chosen build tool and repository. Do not force a migration if the existing structure is already reliable.

## 7. Final recommendation

Start by validating **Web Accessibility QA Inspector**, **SourceLedger**, and **PagePulse Monitor**. They solve repeatable problems and can be prototyped without requiring a complex paid AI backend. Do not build all 30 at once. Validate one, interview 5–10 target users, ship a narrow MVP, measure activation and repeat use, then decide whether to expand.
