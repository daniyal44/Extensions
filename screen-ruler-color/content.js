// Ruler & Color content script: measure distances and sample element colors.
(() => {
  'use strict';

  if (globalThis.__rulerColorLoaded) return;
  globalThis.__rulerColorLoaded = true;

  const L = globalThis.RulerColorLogic;
  const PANEL_ID = 'ruler-panel';
  const LINE_ID = 'ruler-line';
  const LABEL_ID = 'ruler-label';

  let mode = 'ruler';
  let start = null;
  let lineEl = null;
  let labelEl = null;
  let colors = [];
  let panel = null;

  function el(id) {
    return document.getElementById(id);
  }

  function buildPanel() {
    const panelEl = document.createElement('div');
    panelEl.id = PANEL_ID;
    panelEl.setAttribute('role', 'dialog');
    panelEl.setAttribute('aria-label', 'Ruler and color picker');
    panelEl.style.cssText = 'position:fixed;right:16px;bottom:16px;width:260px;background:#fff;color:#1f2328;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,0.25);padding:12px;z-index:2147483647;font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;gap:8px;';

    panelEl.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center">',
      '<strong style="font-size:13px">Ruler &amp; Color</strong>',
      '<span style="font-size:11px;color:#57606a">local</span>',
      '</div>',
      '<div style="display:flex;gap:6px">',
      '<button id="mode-ruler" type="button" style="flex:1;padding:6px;border:1px solid #d0d7de;border-radius:8px;background:#1a73e8;color:#fff;cursor:pointer;font:inherit">Ruler</button>',
      '<button id="mode-color" type="button" style="flex:1;padding:6px;border:1px solid #d0d7de;border-radius:8px;background:#f6f8fa;cursor:pointer;font:inherit">Color</button>',
      '</div>',
      '<div id="preview" style="height:44px;border:1px solid #d0d7de;border-radius:8px;display:flex;align-items:center;justify-content:center;font:600 12px ui-monospace,monospace;">-</div>',
      '<div id="hex" style="font:600 16px ui-monospace,monospace;">-</div>',
      '<div id="rgb" style="font-size:12px;color:#57606a">-</div>',
      '<p id="hint" style="margin:0;font-size:12px;color:#57606a">Choose a mode.</p>',
      '<div id="result" style="font-size:12px;color:#57606a;min-height:18px"></div>',
      '<div style="display:flex;gap:6px">',
      '<button id="copy" type="button" style="flex:1;padding:6px;border:1px solid #d0d7de;border-radius:8px;background:#f6f8fa;cursor:pointer;font:inherit">Copy</button>',
      '<button id="clear" type="button" style="flex:1;padding:6px;border:1px solid #d0d7de;border-radius:8px;background:#fff;cursor:pointer;font:inherit">Clear</button>',
      '</div>',
      '<div id="history" style="display:flex;flex-wrap:wrap;gap:6px"></div>'
    ].join('');

    document.body.appendChild(panelEl);
    panel = panelEl;
  }

  function setResult(text, hex, rgb) {
    el('result').textContent = text;

    if (hex) {
      el('hex').textContent = hex.toUpperCase();
      el('rgb').textContent = rgb || '';
      const textColor = L.contrastText(hex);
      el('hex').style.color = textColor;
      el('rgb').style.color = textColor;
      el('preview').style.background = hex;
      el('preview').style.color = textColor;
    } else {
      el('hex').textContent = '-';
      el('rgb').textContent = '-';
      el('preview').style.background = 'transparent';
      el('preview').style.color = '';
    }
  }

  function ensureOverlay() {
    if (document.getElementById(LINE_ID)) return;
    lineEl = document.createElement('div');
    lineEl.id = LINE_ID;
    lineEl.style.cssText = 'position:fixed;display:none;pointer-events:none;border:1px solid #1a73e8;z-index:2147483646;';

    labelEl = document.createElement('div');
    labelEl.id = LABEL_ID;
    labelEl.style.cssText = 'position:fixed;display:none;pointer-events:none;background:#1a73e8;color:#fff;font:12px system-ui;padding:2px 6px;border-radius:4px;z-index:2147483647;white-space:nowrap;';

    document.body.append(lineEl, labelEl);
  }

  function onMouseDown(event) {
    if (panel.contains(event.target)) return;
    if (event.button !== 0) return;

    start = { x: event.clientX, y: event.clientY };
    ensureOverlay();
    lineEl.style.display = 'block';
    labelEl.style.display = 'block';
    lineEl.style.left = start.x + 'px';
    lineEl.style.top = start.y + 'px';
    lineEl.style.width = '0px';
    lineEl.style.height = '0px';
    labelEl.style.left = start.x + 'px';
    labelEl.style.top = (start.y - 24) + 'px';
    labelEl.textContent = '0 px';
  }

  function onMouseMove(event) {
    if (!start) return;
    const x = event.clientX;
    const y = event.clientY;
    const width = Math.abs(x - start.x);
    const height = Math.abs(y - start.y);

    lineEl.style.left = Math.min(start.x, x) + 'px';
    lineEl.style.top = Math.min(start.y, y) + 'px';
    lineEl.style.width = width + 'px';
    lineEl.style.height = height + 'px';
    labelEl.style.left = Math.min(start.x, x) + 'px';
    labelEl.style.top = Math.min(start.y, y) - 24 + 'px';
    labelEl.textContent = L.distance(start.x, start.y, x, y) + ' px  (' + width + ' \u00d7 ' + height + ')';
  }

  function onMouseUp(event) {
    if (!start) return;
    const width = Math.abs(event.clientX - start.x);
    const height = Math.abs(event.clientY - start.y);
    setResult('Distance: ' + L.distance(start.x, start.y, event.clientX, event.clientY) + ' px \u00b7 ' + width + ' \u00d7 ' + height + ' px');
    start = null;
  }

  function startRuler() {
    mode = 'ruler';
    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('mousemove', onMouseMove, true);
    document.addEventListener('mouseup', onMouseUp, true);
    el('hint').textContent = 'Drag anywhere to measure. Release to see the distance.';
    setResult('Drag to measure.');
  }

  function stopRuler() {
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('mousemove', onMouseMove, true);
    document.removeEventListener('mouseup', onMouseUp, true);
    start = null;
    if (lineEl) { lineEl.remove(); lineEl = null; }
    if (labelEl) { labelEl.remove(); labelEl = null; }
  }

  function sampleColor(target) {
    if (!target || panel.contains(target)) return null;

    const values = [];
    if (target.style) values.push(target.style.backgroundColor);
    const computed = window.getComputedStyle(target);
    values.push(computed.backgroundColor, computed.color);

    for (const value of values) {
      if (!value) continue;
      const parsed = L.parseRgb(value);
      if (!parsed || parsed.a === 0) continue;
      return {
        hex: L.rgbToHex(parsed.r, parsed.g, parsed.b),
        rgb: L.formatRgb(parsed),
        source: value
      };
    }
    return null;
  }

  async function setColor(hex, rgb, source) {
    el('hex').textContent = hex.toUpperCase();
    el('rgb').textContent = rgb || '';
    const textColor = L.contrastText(hex);
    el('hex').style.color = textColor;
    el('rgb').style.color = textColor;
    el('preview').style.background = hex;
    el('preview').style.color = textColor;
    el('hint').textContent = source ? ('Sampled from: ' + source) : 'Color picked.';

    try {
      const result = await chrome.runtime.sendMessage({ type: 'save-color', hex: hex });
      if (result && result.ok) {
        colors = result.colors;
        renderHistory();
      }
    } catch (err) {
      // History is best effort.
    }
  }

  function onColorClick(event) {
    if (panel.contains(event.target)) return;
    const sampled = sampleColor(event.target);
    if (!sampled) return;
    setColor(sampled.hex, sampled.rgb, sampled.source);
  }

  function onColorMove(event) {
    if (panel.contains(event.target)) return;
    const sampled = sampleColor(event.target);
    if (sampled) {
      el('preview').style.background = sampled.hex;
      el('hint').textContent = 'Preview ' + sampled.hex + ' \u00b7 click to keep';
    }
  }

  function startColor() {
    mode = 'color';
    document.addEventListener('click', onColorClick, true);
    document.addEventListener('mousemove', onColorMove, true);
    el('hint').textContent = 'Hover to preview, click to sample the element color.';
    setResult('Click an element to sample its color.');
  }

  function stopColor() {
    document.removeEventListener('click', onColorClick, true);
    document.removeEventListener('mousemove', onColorMove, true);
  }

  function renderHistory() {
    const list = el('history');
    list.textContent = '';

    if (!colors.length) {
      const empty = document.createElement('span');
      empty.style.fontSize = '12px';
      empty.style.color = '#57606a';
      empty.textContent = 'No colors yet';
      list.append(empty);
      return;
    }

    for (const hex of colors) {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'history-item';
      item.style.background = hex;
      item.style.color = L.contrastText(hex);
      item.style.border = '1px solid #d0d7de';
      item.style.borderRadius = '999px';
      item.style.padding = '3px 8px';
      item.style.font = '11px ui-monospace,monospace';
      item.textContent = hex.toUpperCase();
      item.title = hex;
      item.addEventListener('click', () => {
        const rgb = L.hexToRgb(hex);
        setColor(hex, L.formatRgb(rgb), 'history');
      });
      list.append(item);
    }
  }

  async function loadColors() {
    try {
      const result = await chrome.runtime.sendMessage({ type: 'get-colors' });
      if (result && result.ok) colors = result.colors;
    } catch (err) {
      // Ignore storage errors.
    }
    renderHistory();
  }

  function setActive(next) {
    el('mode-ruler').style.background = next === 'ruler' ? '#1a73e8' : '#f6f8fa';
    el('mode-ruler').style.color = next === 'ruler' ? '#fff' : '#1f2328';
    el('mode-color').style.background = next === 'color' ? '#1a73e8' : '#f6f8fa';
    el('mode-color').style.color = next === 'color' ? '#fff' : '#1f2328';
  }

  function init() {
    buildPanel();

    el('mode-ruler').addEventListener('click', () => {
      stopColor();
      startRuler();
      setActive('ruler');
    });

    el('mode-color').addEventListener('click', () => {
      stopRuler();
      startColor();
      setActive('color');
    });

    el('copy').addEventListener('click', async () => {
      const hex = el('hex').textContent;
      if (!hex || hex === '-') return;
      try {
        await navigator.clipboard.writeText(hex);
        el('hint').textContent = 'Copied ' + hex + '.';
      } catch (err) {
        el('hint').textContent = 'Copy failed.';
      }
    });

    el('clear').addEventListener('click', () => {
      stopRuler();
      stopColor();
      setResult('Cleared.');
      el('preview').style.background = 'transparent';
      el('preview').style.color = '';
    });

    startRuler();
    setActive('ruler');
    loadColors();
  }

  init();
})();
