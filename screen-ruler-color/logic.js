// Pure helpers for color conversion and ruler math.
(function (root) {
  'use strict';

  function clamp(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function distance(x1, y1, x2, y2) {
    return Math.round(Math.hypot((Number(x2) || 0) - (Number(x1) || 0), (Number(y2) || 0) - (Number(y1) || 0)));
  }

  function rgbToHex(r, g, b) {
    const toHex = (value) => Math.round(clamp(value, 0, 255)).toString(16).padStart(2, '0');
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function hexToRgb(hex) {
    let value = String(hex || '').trim().replace(/^#/, '');
    if (value.length === 3) value = value.split('').map((char) => char + char).join('');
    if (!/^[0-9a-f]{6}$/i.test(value)) return null;
    return {
      r: parseInt(value.slice(0, 2), 16),
      g: parseInt(value.slice(2, 4), 16),
      b: parseInt(value.slice(4, 6), 16)
    };
  }

  function normalizeHex(hex) {
    const rgb = hexToRgb(hex);
    return rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : null;
  }

  function parseRgb(value) {
    const match = String(value || '').match(
      /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)/i
    );
    if (!match) return null;

    const channel = (raw) => clamp(Math.round(Number(raw)), 0, 255);

    let alpha = 1;
    if (match[4] !== undefined) {
      const rawAlpha = match[4].replace('%', '');
      alpha = match[4].indexOf('%') !== -1 ? Number(rawAlpha) / 100 : Number(rawAlpha);
      if (!Number.isFinite(alpha)) alpha = 1;
    }

    return {
      r: channel(match[1]),
      g: channel(match[2]),
      b: channel(match[3]),
      a: clamp(alpha, 0, 1)
    };
  }

  function formatRgb(color) {
    return 'rgb(' + color.r + ', ' + color.g + ', ' + color.b + ')';
  }

  function luminance(hex) {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;
    const channel = (value) => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
  }

  function contrastText(hex) {
    return luminance(hex) > 0.179 ? '#000000' : '#ffffff';
  }

  const api = {
    clamp: clamp,
    distance: distance,
    rgbToHex: rgbToHex,
    hexToRgb: hexToRgb,
    normalizeHex: normalizeHex,
    parseRgb: parseRgb,
    formatRgb: formatRgb,
    luminance: luminance,
    contrastText: contrastText
  };

  root.RulerColorLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
