# Solar Panel Calculator - build spec

## Goal

A Manifest V3 popup extension that estimates a residential solar system from a
monthly bill or monthly units, showing system size, panel count, production,
offset, savings and payback. Local-only: no API key and no network calls.

## Requirements

- Inputs: mode (bill vs units), monthly bill or units, price per kWh (bill mode),
  sun hours per day, system losses %, panel wattage, cost per watt.
- Outputs: monthly kWh, system kW, panels (ceil, min 1), daily kWh per panel,
  annual kWh, offset %, monthly savings, installed cost, payback (months/years or N/A).
- Validation: bill/price/units > 0 in the active mode; sun 1-8; losses 0-50;
  panel 100-800 W; cost per watt 0-500. Show all errors, never silently clamp
  user input in the popup.
- Persist settings (mode, sun, losses, panel wattage, cost per watt) in
  `chrome.storage.local` under key `solar`; normalize/clamp loaded values.
- Pure logic in `logic.js` with `computePlan`, `normalizeSettings`, formatting
  helpers; no DOM dependencies.

## Files

- manifest.json (MV3, action.default_popup, permissions: storage)
- logic.js
- popup.html, popup.css, popup.js
- test/logic.test.js, test/popup.test.js (node:test + jsdom, stubbed chrome.storage)
- README.md, package.json (test script), .gitignore (node_modules/)

## Test plan

1. Bill mode: 5000 bill / 20 per kWh -> 250 kWh; system size matches formula.
2. Units mode: units used directly; bill fields ignored.
3. Losses increase system size and cost (annual production is size-compensated).
4. Panel count rounds up and is at least 1 for tiny usage.
5. Payback: 0 cost -> 0 months; higher cost per watt -> longer payback.
6. Invalid inputs rejected with messages covering bill, price, units, sun, losses,
   panel wattage, cost.
7. normalizeSettings defaults and clamps (sun 20 -> 8, losses -5 -> 0, panel 2000 -> 800, cost 9999 -> 500).
8. Popup renders results for defaults; zero bill shows an error and clears results.

## Constraints

- No credentials, no network, no external data.
- Keep `logic.js` pure and unit-testable; DOM logic only in popup.js.
- Do not commit node_modules or package-lock conflicts; devDependency jsdom is fine.
