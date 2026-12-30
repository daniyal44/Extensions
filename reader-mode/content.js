// Reader Mode content script: extracts the main article and shows a clean overlay.
(() => {
  'use strict';

  if (globalThis.__readerModeLoaded) return;
  globalThis.__readerModeLoaded = true;

  const L = globalThis.ReaderModeLogic;
  const BUTTON_ID = 'reader-btn';
  const OVERLAY_ID = 'reader-overlay';
  const MAX_TEXT = 200000;

  const REMOVE_SELECTORS = 'script, style, nav, aside, footer, form, iframe, [role="navigation"], [role="complementary"], [aria-hidden="true"]';

  let overlay = null;
  let currentText = '';

  function extractArticleText() {
    const candidates = ['article', 'main', '[role="main"]', 'div'];
    let best = '';
    let bestLength = 0;

    for (const selector of candidates) {
      for (const node of document.querySelectorAll(selector)) {
        if (node.matches(REMOVE_SELECTORS)) continue;
        const clone = node.cloneNode(true);
        clone.querySelectorAll(REMOVE_SELECTORS).forEach((child) => child.remove());
        const text = L.cleanArticleText(clone.innerText || clone.textContent || '');
        if (text.length > bestLength) {
          bestLength = text.length;
          best = text;
        }
      }
    }

    if (bestLength < 200 && document.body) {
      const clone = document.body.cloneNode(true);
      clone.querySelectorAll(REMOVE_SELECTORS).forEach((child) => child.remove());
      const fallback = L.cleanArticleText(clone.innerText || clone.textContent || '');
      if (fallback.length > bestLength) best = fallback;
    }

    return best.slice(0, MAX_TEXT);
  }

  function renderContent(root, text) {
    const content = root.querySelector('.content');
    content.textContent = '';

    const paragraphs = L.chunkText(text);
    if (!paragraphs.length) {
      content.textContent = 'No readable text found on this page.';
      return;
    }

    for (const paragraph of paragraphs) {
      const p = document.createElement('p');
      p.textContent = paragraph;
      content.append(p);
    }
  }

  function applySettings(root, settings) {
    const colors = L.themeColors(settings.theme);
    const panel = root.querySelector('.panel');
    const content = root.querySelector('.content');

    root.querySelector('.theme').value = settings.theme;
    root.querySelector('.size').value = String(settings.fontSize);
    root.querySelector('.width').value = String(settings.width);

    panel.style.background = colors.background;
    content.style.background = colors.background;
    content.style.color = colors.color;
    content.style.fontSize = settings.fontSize + 'px';
    content.style.maxWidth = settings.width + 'px';
    content.style.margin = '0 auto';
    content.dataset.theme = settings.theme;
  }

  async function openReader() {
    if (overlay) {
      overlay.remove();
      overlay = null;
    }

    const data = await chrome.storage.local.get('reader');
    const settings = L.normalizeSettings(data.reader);
    const text = extractArticleText();
    currentText = text;

    const host = document.createElement('div');
    host.id = OVERLAY_ID;
    const root = host.attachShadow({ mode: 'open' });

    root.innerHTML = [
      '<style>',
      ':host { all: initial; }',
      '.panel { position: fixed; inset: 0; z-index: 2147483647; display: flex; flex-direction: column; }',
      'header { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid #d0d7de; font: 13px system-ui, sans-serif; }',
      'header .title { font-weight: 600; flex: 1; }',
      'header button { font: inherit; cursor: pointer; border: 1px solid #d0d7de; border-radius: 8px; background: #f6f8fa; padding: 5px 10px; }',
      '.controls { display: flex; gap: 14px; align-items: center; padding: 8px 14px; border-bottom: 1px solid #d0d7de; font: 12px system-ui, sans-serif; color: #57606a; flex-wrap: wrap; }',
      '.content { flex: 1; overflow: auto; padding: 24px; font-size: 18px; line-height: 1.6; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }',
      '.content p { margin: 0 0 1em; }',
      '.status { padding: 0 14px 10px; font: 12px system-ui, sans-serif; color: #57606a; margin: 0; }',
      '</style>',
      '<div class="panel">',
      '<header>',
      '<span class="title">Reader</span>',
      '<button class="save" type="button">Save</button>',
      '<button class="copy" type="button">Copy</button>',
      '<button class="close" type="button">Close</button>',
      '</header>',
      '<div class="controls">',
      '<label>Theme <select class="theme"><option value="light">Light</option><option value="dark">Dark</option><option value="sepia">Sepia</option></select></label>',
      '<label>Text <input class="size" type="range" min="14" max="24" step="1"></label>',
      '<label>Width <input class="width" type="range" min="400" max="1200" step="50"></label>',
      '</div>',
      '<div class="content"></div>',
      '<p class="status"></p>',
      '</div>'
    ].join('');

    document.body.appendChild(host);
    overlay = host;

    applySettings(root, settings);
    renderContent(root, text);

    const status = root.querySelector('.status');

    root.querySelector('.close').addEventListener('click', () => {
      host.remove();
      overlay = null;
    });

    root.querySelector('.theme').addEventListener('change', (event) => {
      settings.theme = event.target.value;
      applySettings(root, settings);
      chrome.storage.local.set({ reader: settings });
    });

    root.querySelector('.size').addEventListener('input', (event) => {
      settings.fontSize = Number(event.target.value);
      applySettings(root, settings);
      chrome.storage.local.set({ reader: settings });
    });

    root.querySelector('.width').addEventListener('input', (event) => {
      settings.width = Number(event.target.value);
      applySettings(root, settings);
      chrome.storage.local.set({ reader: settings });
    });

    root.querySelector('.copy').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentText);
        status.textContent = 'Text copied.';
      } catch (err) {
        status.textContent = 'Copy failed.';
      }
    });

    root.querySelector('.save').addEventListener('click', async () => {
      try {
        const result = await chrome.runtime.sendMessage({
          type: 'save-reading',
          title: document.title,
          url: location.href,
          excerpt: L.excerpt(currentText, 400)
        });
        status.textContent = result && result.ok ? 'Reading saved.' : 'Could not save.';
      } catch (err) {
        status.textContent = 'Could not save.';
      }
    });
  }

  function ensureButton() {
    if (document.getElementById(BUTTON_ID)) return;
    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.type = 'button';
    btn.textContent = 'Reader';
    btn.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483646;padding:8px 12px;border:0;border-radius:999px;background:#1f2328;color:#fff;font:12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.25);';
    btn.addEventListener('click', () => openReader());
    document.body.appendChild(btn);
  }

  ensureButton();
})();
