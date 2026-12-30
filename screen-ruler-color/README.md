# Ruler & Color - Measure and Sample

Chrome extension (Manifest V3) with a floating panel for two local jobs:
**Ruler** (measure pixel distances on any page) and **Color** (sample the text or
background color of the element under your cursor). Fully local - **no API key
and no network**, so demo mode works instantly.

Built from [`MASTER_PROMPT.md`](MASTER_PROMPT.md) (rank #18).

## Install (load unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. The panel appears bottom-right on pages. Use **Ruler** or **Color**.

## Ruler

1. Click **Ruler** (default).
2. Drag from the start point to the end point anywhere on the page.
3. A line/rectangle follows the drag and the label shows distance and width x
   height; on release the panel shows the same numbers.

The overlay listens on the document in the capture phase and ignores clicks on
the panel itself.

## Color

1. Click **Color**.
2. Hover an element to preview its background color (fallback: text color) in
   the swatch and hint.
3. Click to keep it. The panel shows uppercase hex, `rgb(r, g, b)`, a swatch, and
   a black/white readable text color for that background.
4. **Copy** copies the hex; **Clear** resets; recent colors (max 20, newest
   first, no consecutive duplicates) appear as chips and clicking a chip re-applies
   it.

## Logic

- `rgbToHex` / `hexToRgb` (3- and 6-digit), `normalizeHex`, `parseRgb`
  (`rgb()`, `rgba()`, percentage alpha), `formatRgb`.
- `luminance` (WCAG-style relative luminance) and `contrastText` (black above a
  threshold, white below).
- `distance` (rounded `Math.hypot`), `clamp`.

The color picker samples CSS colors (inline then computed background, then text
color), not screenshot pixels - it is a UI/element picker, not an eyedropper for
any pixel on screen.

## Permissions and data

- `storage` - recent color history (key `ruler`, max 20 hex values).
- `activeTab` - active tab access when invoking the extension.

Content scripts run on all URLs; no requests leave the browser.

## Tests

```sh
npm install
npm test
```

14 tests: hex conversion/clamping, 3- and 6-digit parsing, `normalizeHex`,
`parseRgb` incl. alpha/percent/invalid, `formatRgb`, `contrastText`, `distance`,
`clamp`; background save/get ordering, 20 cap, consecutive dedupe, invalid hex;
and content panel ruler drag distance, color sampling + save, and history render.

## Limits and next steps

- No screenshot-pixel eyedropper (`captureVisibleTab`/canvas readback not wired
  yet); colors come from element CSS.
- No angle/perimeter measurement, no image upload, no export of measurements.
- Upgrade path: pixel eyedropper via `tabs.captureVisibleTab` + canvas, CMYK/
  HSV display, contrast-ratio vs a chosen background, and measurement history.
