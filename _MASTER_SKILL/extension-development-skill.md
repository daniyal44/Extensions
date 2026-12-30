# Chrome Extension Development Skill: Manifest V3 Best Practices

This document is the **master skill** for building Chrome extensions. It covers the
entire development lifecycle from requirements to release, and should be treated as
an authoritative reference for any AI agent or developer building an extension.

## 1. Requirements & Discovery
- **Identify core features:** start with the extension's main purpose, target audience
  and key user stories. Example: "User should be able to click a button and get a
  summary of the current page."
- **Minimum Viable Product (MVP):** list the essential features first and deprioritise
  nice-to-haves.
- **Permission principle:** request the minimum permissions needed (e.g. `storage`,
  `activeTab`, or specific host permissions). Extra permissions raise privacy
  concerns and reduce store trust.

## 2. Architecture & Structure
- **Manifest V3 (MV3):** `manifest.json` declares metadata, permissions, content
  scripts and the service worker (background script). All modern Chrome extensions
  require MV3.
- **Content scripts vs background:** use content scripts to interact with page DOM;
  use a service worker for background tasks, API calls, alarms and shared logic.
  Content scripts can message the background worker.
- **UI components:** plan browser-action popups, page-action buttons or context
  menus. Design HTML/CSS for popups or side panels. MV3 popups must not use inline
  scripts (strict CSP).
- **Data storage:** use `chrome.storage.local` or `chrome.storage.sync` for settings,
  notes, tasks etc. Keep schemas simple (JSON objects).

## 3. Manifest V3 & Permissions
- `manifest.json` fields: `manifest_version: 3`, `name`, `version`, `description`,
  plus `action`, `content_scripts` and `background.service_worker`.
- **Permissions:** ask for the narrowest host permissions (specific URLs or
  `*://*.example.com/*`). Use `<all_urls>` only when the feature truly requires it.
  Declare only needed API permissions (`storage`, `tabs`, `alarms`, `notifications`,
  etc.) and document why each is used.
- **CSP:** MV3 enforces a strict CSP. No `eval` or unsafe code; use static files or
  `chrome.scripting` for dynamic injection.
- **Declarative Net Request:** for network filtering/ad blocking use
  `declarativeNetRequest` rules rather than `webRequest` in MV3.

## 4. Privacy & Security
- **Least privilege:** request only necessary permissions.
- **Transparent data use:** if an external API (e.g. an AI service) is used, document
  how data is sent and used; let users enter their own API keys.
- **No sensitive storage:** avoid storing PII; never hardcode API secrets in MV3
  (they are visible in the bundle).
- **Third-party code:** vet libraries (e.g. PDF annotation) and use well-known,
  secure ones.

## 5. User Experience (UX)
- **Clarity:** intuitive UI, clear icons and labels (a floating "+" means add-item).
- **Feedback:** visual feedback for actions (loading spinner, "saved" confirmation).
- **Defaults:** reasonable defaults (interval, currency) with a settings page to
  customise.
- **Performance:** efficient content scripts; avoid slowing page load; debounce input.
- **Offline functionality:** where possible, keep core features usable offline
  (e.g. a to-do list without internet).

## 6. Accessibility
- **Keyboard navigation:** all UI elements focusable and operable via keyboard
  (`<button>`, `role="button"`, `:focus` styles).
- **ARIA labels:** icon-only controls need `aria-label`; overlays need a label.
- **Contrast and fonts:** sufficient contrast, scalable fonts (no fixed sizes only).
- **Screen readers:** test popups/overlays with a screen reader.

## 7. Implementation Guidelines
- **Coding style:** consistent JS/HTML/CSS; use a linter (ESLint) and CSS checks.
- **Modular code:** organise into modules/classes (`popup.js`, `content.js`,
  `background.js`); keep functions single-purpose.
- **Messaging:** use `chrome.runtime.sendMessage` / `chrome.runtime.onMessage` and
  validate message formats.
- **APIs:** wrap external calls in try/catch, handle rate limits, check Chrome API
  errors.
- **Data model:** define a clear model (e.g. tasks as `{id, title, done, timestamp}`)
  and document it in comments.
- **Error handling:** anticipate no network, permission denied, storage quota; show
  user-friendly messages.

## 8. Testing & QA
- **Unit testing:** test pure functions (formatting, calculations) with a JS framework
  such as Jest.
- **Manual testing:** multiple OSes and Chrome versions; verify MV3 service worker
  lifecycle.
- **Content script testing:** test on target sites (Gmail, Amazon) for selectors/DOM
  behaviour.
- **Edge cases:** no-permission scenarios, offline behaviour.
- **Accessibility testing:** Lighthouse or Accessibility Insights.
- **Performance:** ensure content scripts do not significantly slow pages.

## 9. Packaging & Publishing
- **Assets:** icons at 48x48 and 128x128 PNG; a store banner if needed.
- **README:** description, usage instructions and changelog.
- **Store manifest:** privacy policy link where required; correct `short_name` and
  `name`.
- **License:** include a LICENSE file for open-source code.
- **Store compliance:** follow Chrome Web Store policies (no prohibited content,
  proper disclosures).

## 10. Debugging & Release
- **Console logging:** wrap logs so they can be disabled in production.
- **Chrome DevTools:** `chrome://extensions` with Developer mode -> Load unpacked;
  inspect the service worker.
- **Versioning:** bump `version` per release; use semantic versioning.
- **Release checklist:** works offline if needed, no console errors in background or
  content, all permissions accounted for.
- **Phased rollout:** publish unlisted for beta, collect feedback.

*This skill file should be provided to any AI development agent to guide consistent
extension building.*
