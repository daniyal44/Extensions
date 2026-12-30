// HoverConvert content script: shows a conversion tooltip on hover.
(() => {
  'use strict';

  if (globalThis.__hoverConvertLoaded) return;
  globalThis.__hoverConvertLoaded = true;

  const L = globalThis.HoverConvertLogic;
  const KEY = 'hoverconvert';

  const tooltip = document.createElement('div');
  tooltip.id = 'hoverconvert-tooltip';
  tooltip.setAttribute('role', 'status');
  tooltip.style.cssText = [
    'position:fixed',
    'display:none',
    'z-index:2147483647',
    'pointer-events:none',
    'max-width:280px',
    'padding:6px 9px',
    'border-radius:8px',
    'background:#1f2328',
    'color:#fff',
    'font:12px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    'box-shadow:0 4px 14px rgba(0,0,0,0.25)'
  ].join(';');
  document.documentElement.appendChild(tooltip);

  let rates = null;
  let home = 'USD';

  function hide() {
    tooltip.style.display = 'none';
  }

  function show(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.style.display = 'block';
    const gap = 12;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    let left = x + gap;
    let top = y + gap;
    if (left + width > window.innerWidth - 8) left = x - width - gap;
    if (top + height > window.innerHeight - 8) top = y - height - gap;
    tooltip.style.left = Math.max(8, left) + 'px';
    tooltip.style.top = Math.max(8, top) + 'px';
  }

  function caretPoint(x, y) {
    if (typeof document.caretRangeFromPoint === 'function') {
      const range = document.caretRangeFromPoint(x, y);
      return range ? { node: range.startContainer, offset: range.startOffset } : null;
    }
    if (typeof document.caretPositionFromPoint === 'function') {
      const position = document.caretPositionFromPoint(x, y);
      return position ? { node: position.offsetNode, offset: position.offset } : null;
    }
    return null;
  }

  function handleMove(event) {
    if (!rates) return;
    const point = caretPoint(event.clientX, event.clientY);
    if (!point || !point.node || point.node.nodeType !== 3) {
      hide();
      return;
    }
    const text = point.node.data || '';
    if (!text) {
      hide();
      return;
    }
    const match = L.findAmountNear(text, point.offset);
    if (!match) {
      hide();
      return;
    }

    const converted = L.convertAmount(match.value, match.currency, home, rates);
    const fromRate = rates[match.currency];
    const toRate = rates[home];
    const rate = (fromRate && toRate && fromRate > 0 && toRate > 0) ? toRate / fromRate : null;

    const html = '<strong>' + match.currency + ' ' + match.value.toFixed(2) + '</strong>';
    if (converted === null) {
      tooltip.innerHTML = html + '<br><span style="opacity:.75">Rate unavailable</span>';
    } else {
      tooltip.innerHTML = html +
        '<br>≈ ' + L.formatMoney(converted, home) +
        (rate ? ' <span style="opacity:.7">(1 ' + match.currency + ' = ' + rate.toFixed(4) + ' ' + home + ')</span>' : '');
    }
    show(tooltip.innerHTML, event.clientX, event.clientY);
  }

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    home = store.homeCurrency || 'USD';
    rates = store.rates || L.DEFAULT_RATES;
  }).catch(() => {
    rates = L.DEFAULT_RATES;
  });

  document.addEventListener('mousemove', handleMove, true);
  window.addEventListener('scroll', hide, true);
  document.addEventListener('mouseleave', hide);
})();
