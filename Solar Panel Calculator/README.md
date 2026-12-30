# Solar Panel Calculator

Estimate the solar system you need for a monthly electricity bill or monthly
units, and see panels, production, offset, savings and payback. Everything runs
locally in the popup: no API key, no network, no tracking.

## Features

- Two input modes: monthly bill + price per kWh, or monthly units (kWh).
- Adjustable peak sun hours, system losses, panel wattage and cost per watt.
- Results: monthly usage, system size (kW), panel count (rounded up), daily
  production per panel, annual production, offset vs usage, monthly savings,
  installed cost and payback period.
- Settings (sun hours, losses, panel wattage, cost per watt) persist in
  `chrome.storage.local` and reload when the popup opens.
- Validation with clear error messages for zero/negative or out-of-range inputs.

## Formulas (simplified estimate)

- Monthly usage: `bill / pricePerKwh` (bill mode) or the entered units.
- System size: `(monthlyKwh / 30 / sunHours) / (1 - losses)`.
- Panels: `ceil(systemKw * 1000 / panelWatts)`, minimum 1.
- Annual production: `systemKw * sunHours * 365 * (1 - losses)`.
- Offset: `annualProduction / (monthlyUsage * 12)`.
- Monthly savings: `min(monthlyUsage, annualProduction / 12) * pricePerKwh`.
- Installed cost: `systemKw * 1000 * costPerWatt`.
- Payback: `installedCost / monthlySavings` (or 0 when cost is 0).

These are planning estimates, not a site survey. They do not model shading,
roof orientation/tilt, weather, inverter clipping, battery, net-metering rules,
taxes or subsidies. Use a local installer or a proper design tool for a real
installation.

## Files

- `manifest.json` - MV3, popup only, `storage` permission.
- `logic.js` - pure calculations, formatting, normalization/validation.
- `popup.html` / `popup.css` / `popup.js` - input form, live results, settings save.
- `test/logic.test.js` - calculation, rounding, payback, validation, normalization.
- `test/popup.test.js` - popup render and invalid-input behavior with jsdom.

## Test

```sh
npm install
npm test
```

9 tests, all passing (`node --test`). Tests use jsdom and a stubbed `chrome.storage`
API; real Chrome loading is not used here.

## Install

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Open the popup, enter your bill/units and click **Calculate**.

## Notes

- Currency is whatever you enter; no conversion is performed.
- All inputs are in one local popup; nothing leaves the browser.
