// ThreadPeek content script: adds a Summarize thread button to webmail.
(() => {
  'use strict';

  if (globalThis.__threadPeekLoaded) return;
  globalThis.__threadPeekLoaded = true;

  const L = globalThis.ThreadPeekLogic;
  const BUTTON_ID = 'threadpeek-btn';
  const MODAL_ID = 'threadpeek-modal';

  function extractThreadText() {
    const selectors = [
      'div[role="main"]',
      'div.g',
      'div[aria-label="Message body"]',
      'div.ThreadedMessageContent'
    ];

    for (const selector of selectors) {
      const node = document.querySelector(selector);
      if (node) {
        const nodeText = (node.innerText || node.textContent || '').trim();
        if (nodeText.length > 200) return nodeText;
      }
    }

    const bodyText = document.body ? (document.body.innerText || document.body.textContent || '') : '';
    return bodyText && bodyText.trim().length > 200 ? bodyText : '';
  }

  function ensureButton() {
    if (document.getElementById(BUTTON_ID)) return;
    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.type = 'button';
    btn.textContent = 'Summarize thread';
    btn.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483646;padding:8px 12px;border:0;border-radius:999px;background:#1a73e8;color:#fff;font:12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.2);cursor:pointer;';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openModal();
    });
    document.body.appendChild(btn);
  }

  function openModal() {
    const existing = document.getElementById(MODAL_ID);
    if (existing) {
      existing.remove();
      return;
    }

    const modal = document.createElement('div');
    modal.id = MODAL_ID;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-label', 'Summarize email thread');
    modal.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;padding:16px;font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;';

    const box = document.createElement('div');
    box.style.cssText = 'width:560px;max-width:100%;max-height:85vh;overflow:auto;background:#fff;color:#1f2328;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.35);padding:16px;display:flex;flex-direction:column;gap:10px;';

    const style = 'width:100%;box-sizing:border-box;padding:7px 9px;font:inherit;border:1px solid #d0d7de;border-radius:6px;';

    box.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center">',
      '<strong style="font-size:14px">Summarize thread</strong>',
      '<button id="tp-close" type="button" style="border:1px solid #d0d7de;border-radius:6px;background:#fff;cursor:pointer;padding:4px 8px;font:inherit">Close</button>',
      '</div>',
      '<label for="tp-text" style="font-size:11px;color:#57606a">Thread text (edit or trim if needed)</label>',
      '<textarea id="tp-text" rows="6" style="' + style + '"></textarea>',
      '<div style="display:flex;gap:8px;flex-wrap:wrap">',
      '<label style="font-size:11px;color:#57606a">Mode',
      '<select id="tp-mode" style="' + style + '">',
      '<option value="bullets" selected>Bullets</option>',
      '<option value="short">Short paragraph</option>',
      '</select>',
      '</label>',
      '<label style="font-size:11px;color:#57606a">Sentences',
      '<input id="tp-max" type="number" min="1" max="10" value="3" style="' + style + '">',
      '</label>',
      '<button id="tp-run" type="button" style="padding:8px 12px;border:0;border-radius:8px;background:#1a73e8;color:#fff;cursor:pointer;font:inherit">Summarize</button>',
      '</div>',
      '<p id="tp-status" style="font-size:12px;color:#57606a;margin:0"></p>',
      '<div id="tp-output" style="display:flex;flex-direction:column;gap:10px"></div>',
      '<div style="display:flex;gap:8px">',
      '<button id="tp-copy" type="button" style="padding:7px 10px;border:1px solid #d0d7de;border-radius:8px;background:#f6f8fa;cursor:pointer;font:inherit">Copy summary</button>',
      '</div>'
    ].join('');

    modal.append(box);
    document.body.appendChild(modal);

    let lastSummary = '';
    const text = box.querySelector('#tp-text');
    const mode = box.querySelector('#tp-mode');
    const max = box.querySelector('#tp-max');
    const output = box.querySelector('#tp-output');
    const status = box.querySelector('#tp-status');

    text.value = extractThreadText();

    box.querySelector('#tp-close').addEventListener('click', () => modal.remove());

    box.querySelector('#tp-run').addEventListener('click', async () => {
      status.textContent = 'Summarizing...';
      try {
        const result = await chrome.runtime.sendMessage({
          type: 'summarize',
          text: text.value,
          mode: mode.value,
          maxSentences: Number(max.value) || 3
        });

        if (!result || !result.ok) {
          output.textContent = '';
          status.textContent = (result && result.error) || 'Summarization failed.';
          return;
        }

        output.textContent = '';
        const summary = document.createElement('section');
        summary.style.cssText = 'border:1px solid #d0d7de;border-radius:8px;padding:10px;white-space:pre-wrap';
        const summaryTitle = document.createElement('div');
        summaryTitle.style.fontWeight = '600';
        summaryTitle.textContent = 'Summary';
        const summaryBody = document.createElement('div');
        summaryBody.style.marginTop = '4px';
        summaryBody.textContent = result.summary;
        summary.append(summaryTitle, summaryBody);
        output.append(summary);

        if (result.keyPoints && result.keyPoints.length) {
          const points = document.createElement('section');
          points.style.cssText = 'border:1px solid #d0d7de;border-radius:8px;padding:10px';
          const title = document.createElement('div');
          title.style.fontWeight = '600';
          title.textContent = 'Key points';
          const list = document.createElement('ul');
          list.style.margin = '4px 0 0 16px';
          for (const point of result.keyPoints) {
            const li = document.createElement('li');
            li.textContent = point;
            list.append(li);
          }
          points.append(title, list);
          output.append(points);
        }

        if (result.actionItems && result.actionItems.length) {
          const actions = document.createElement('section');
          actions.style.cssText = 'border:1px solid #d0d7de;border-radius:8px;padding:10px';
          const title = document.createElement('div');
          title.style.fontWeight = '600';
          title.textContent = 'Action items';
          const list = document.createElement('ul');
          list.style.margin = '4px 0 0 16px';
          for (const item of result.actionItems) {
            const li = document.createElement('li');
            li.textContent = item;
            list.append(li);
          }
          actions.append(title, list);
          output.append(actions);
        }

        lastSummary = result.summary;
        status.textContent = result.demo ? 'Local summary (no AI key).' : 'AI summary.';
      } catch (err) {
        output.textContent = '';
        status.textContent = 'Request failed.';
      }
    });

    box.querySelector('#tp-copy').addEventListener('click', async () => {
      if (!lastSummary) return;
      try {
        await navigator.clipboard.writeText(lastSummary);
        status.textContent = 'Summary copied.';
      } catch (err) {
        status.textContent = 'Copy failed.';
      }
    });

    text.focus();
  }

  function init() {
    ensureButton();
  }

  init();
})();
