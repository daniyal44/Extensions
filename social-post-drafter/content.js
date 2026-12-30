// PostGenie content script: adds an AI Assist button to post editors and a dialog.
(() => {
  'use strict';

  if (globalThis.__postGenieLoaded) return;
  globalThis.__postGenieLoaded = true;

  const L = globalThis.PostGenieLogic;
  const DIALOG_ID = 'postgenie-dialog';
  const BUTTON_ID = 'postgenie-btn';

  function findEditor() {
    const platform = L.detectPlatform(location.hostname);
    const config = L.PLATFORMS[platform];
    const selectors = config ? config.selectors : ['div[role="textbox"][contenteditable="true"]'];
    for (const selector of selectors) {
      const el = document.querySelector(selector);
      if (el) return el;
    }
    return null;
  }

  function getText(editor) {
    if (!editor) return '';
    if (editor.tagName === 'TEXTAREA') return editor.value || '';
    return editor.innerText || editor.textContent || '';
  }

  function setText(editor, text) {
    if (!editor) return;
    editor.focus();

    if (editor.tagName === 'TEXTAREA') {
      editor.value = text;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }

    const range = document.createRange();
    range.selectNodeContents(editor);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }

    if (typeof document.execCommand === 'function') {
      document.execCommand('insertText', false, text);
    } else {
      editor.textContent = text;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function ensureButton(editor) {
    if (!editor || document.getElementById(BUTTON_ID)) return;

    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.type = 'button';
    btn.textContent = 'AI Assist';
    btn.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483646;padding:8px 12px;border:0;border-radius:999px;background:#1f6feb;color:#fff;font:12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.25);cursor:pointer;';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openDialog(editor);
    });

    document.body.appendChild(btn);
  }

  function openDialog(editor) {
    if (document.getElementById(DIALOG_ID)) return;

    const dialog = document.createElement('div');
    dialog.id = DIALOG_ID;
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-label', 'PostGenie assist');
    dialog.style.cssText = 'position:fixed;right:24px;top:80px;width:360px;max-width:calc(100vw - 24px);background:#fff;color:#1f2328;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.3);padding:14px;z-index:2147483647;font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;gap:8px;';

    const style = 'width:100%;box-sizing:border-box;padding:7px 9px;font:inherit;border:1px solid #d0d7de;border-radius:6px;';
    dialog.innerHTML = [
      '<div style="font-weight:600">PostGenie</div>',
      '<label for="pg-mode" style="font-size:11px;color:#57606a">Mode</label>',
      '<select id="pg-mode" style="' + style + '">',
      '<option value="formal">Formal tone</option>',
      '<option value="hashtags">Add hashtags</option>',
      '<option value="rephrase" selected>Rephrase for clarity</option>',
      '<option value="shorten">Shorten</option>',
      '</select>',
      '<label for="pg-input" style="font-size:11px;color:#57606a">Text</label>',
      '<textarea id="pg-input" rows="5" style="' + style + '"></textarea>',
      '<button id="pg-generate" type="button" style="padding:8px 10px;border:0;border-radius:6px;background:#1f6feb;color:#fff;cursor:pointer;font:inherit">Generate</button>',
      '<p id="pg-status" style="font-size:12px;color:#57606a;margin:0"></p>',
      '<div id="pg-output" style="white-space:pre-wrap;border:1px solid #d0d7de;border-radius:8px;padding:8px;max-height:180px;overflow:auto;display:none"></div>',
      '<div style="display:flex;gap:6px">',
      '<button id="pg-insert" type="button" style="padding:6px 9px;border:1px solid #d0d7de;border-radius:6px;background:#f6f8fa;cursor:pointer;font:inherit">Insert into post</button>',
      '<button id="pg-copy" type="button" style="padding:6px 9px;border:1px solid #d0d7de;border-radius:6px;background:#f6f8fa;cursor:pointer;font:inherit">Copy</button>',
      '<button id="pg-close" type="button" style="padding:6px 9px;border:1px solid #d0d7de;border-radius:6px;background:#fff;cursor:pointer;font:inherit">Close</button>',
      '</div>'
    ].join('');

    document.body.appendChild(dialog);

    const input = dialog.querySelector('#pg-input');
    const output = dialog.querySelector('#pg-output');
    const status = dialog.querySelector('#pg-status');
    const generate = dialog.querySelector('#pg-generate');
    const insert = dialog.querySelector('#pg-insert');
    const mode = dialog.querySelector('#pg-mode');

    input.value = getText(editor);

    dialog.querySelector('#pg-close').addEventListener('click', () => dialog.remove());

    generate.addEventListener('click', async () => {
      status.textContent = 'Generating...';
      generate.disabled = true;
      try {
        const result = await chrome.runtime.sendMessage({
          type: 'enhance',
          text: input.value,
          mode: mode.value
        });

        if (!result || !result.ok) {
          output.style.display = 'none';
          status.textContent = (result && result.error) || 'Generation failed.';
          return;
        }

        output.textContent = result.text;
        output.style.display = 'block';
        status.textContent = result.demo ? 'Demo result (no API key).' : 'AI result.';
      } catch (err) {
        output.style.display = 'none';
        status.textContent = 'Request failed.';
      } finally {
        generate.disabled = false;
      }
    });

    insert.addEventListener('click', () => {
      const text = output.textContent;
      if (!text) return;
      setText(editor, text);
      status.textContent = 'Inserted into the post editor.';
      dialog.remove();
    });

    dialog.querySelector('#pg-copy').addEventListener('click', async () => {
      const text = output.textContent;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'Copied.';
      } catch (err) {
        status.textContent = 'Copy failed.';
      }
    });

    input.focus();
  }

  function init() {
    ensureButton(findEditor());
  }

  init();
})();
