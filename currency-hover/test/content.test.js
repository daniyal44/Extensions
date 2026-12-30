const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const logicSrc = fs.readFileSync(path.join(EXT, 'logic.js'), 'utf8');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

const tick = (ms = 20) => new Promise((r) => setTimeout(r, ms));

function setup(html, store) {
  const dom = new JSDOM('<!doctype html><body>' + html + '</body>', { runScripts: 'outside-only', url: 'https://shop.example/' });
  const { window } = dom;
  const data = store || { homeCurrency: 'USD', rates: { USD: 1, EUR: 0.9 }, updatedAt: null, source: 'default' };

  window.chrome = {
    storage: {
      local: {
        get: (key) => Promise.resolve(key === 'hoverconvert' ? { hoverconvert: data } : {})
      }
    }
  };

  window.eval(logicSrc);
  window.eval(contentSrc);
  return { window, data };
}

function hover(window, textNode, offset) {
  window.document.caretRangeFromPoint = () => ({ startContainer: textNode, startOffset: offset });
  window.document.dispatchEvent(new window.MouseEvent('mousemove', { clientX: 20, clientY: 20, bubbles: true }));
}

test('shows a conversion tooltip for a hovered price', async () => {
  const { window } = setup('<p>The jacket costs €45,50 today.</p>');
  await tick();

  const textNode = window.document.querySelector('p').firstChild;
  hover(window, textNode, 0);
  await tick(20);

  const tooltip = window.document.getElementById('hoverconvert-tooltip');
  assert.equal(tooltip.style.display, 'block');
  assert.ok(tooltip.textContent.includes('EUR'));
  assert.ok(tooltip.textContent.includes('USD'));
  assert.ok(tooltip.textContent.includes('≈'));
  assert.ok(tooltip.textContent.includes('50.56 USD'));
});

test('hides the tooltip when the hovered text has no price', async () => {
  const { window } = setup('<p>Nothing to see here.</p>');
  await tick();

  const textNode = window.document.querySelector('p').firstChild;
  hover(window, textNode, 0);
  await tick(20);

  const tooltip = window.document.getElementById('hoverconvert-tooltip');
  assert.equal(tooltip.style.display, 'none');
});
