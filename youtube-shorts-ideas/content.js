// ShortIdea content script: adds a Shorts ideas button and panel on YouTube.
(() => {
  'use strict';

  if (globalThis.__shortIdeaLoaded) return;
  globalThis.__shortIdeaLoaded = true;

  const L = globalThis.ShortIdeaLogic;
  const BUTTON_ID = 'shortidea-btn';
  const PANEL_ID = 'shortidea-panel';

  function channelKey() {
    const channel = location.pathname.match(/^\/channel\/(UC[\w-]{20,})/);
    if (channel) return channel[1];
    const handle = location.pathname.match(/^\/@([\w.-]+)/);
    if (handle) return handle[1];
    return 'slug:' + (document.title || location.hostname).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 60);
  }

  function channelTitle() {
    const el = document.querySelector('ytd-channel-name #text, ytd-channel-name a, h1.ytd-channel-name');
    return (el && el.textContent ? el.textContent : document.title || '').trim();
  }

  function videoTitles() {
    const nodes = document.querySelectorAll(
      'ytd-video-renderer #video-title, ytd-grid-video-renderer #video-title, ytd-channel-video-renderer #video-title'
    );
    const titles = [];
    for (const node of nodes) {
      const title = (node.textContent || '').trim();
      if (title) titles.push(title);
    }
    return titles.slice(0, 20);
  }

  function ensureButton() {
    if (document.getElementById(BUTTON_ID)) return;
    const btn = document.createElement('button');
    btn.id = BUTTON_ID;
    btn.type = 'button';
    btn.textContent = 'Shorts ideas';
    btn.style.cssText = 'position:fixed;right:16px;bottom:24px;z-index:2147483646;padding:8px 12px;border:0;border-radius:999px;background:#f0f0f0;color:#1f2328;font:12px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,0.2);cursor:pointer;';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      togglePanel();
    });
    document.body.appendChild(btn);
  }

  function togglePanel() {
    const existing = document.getElementById(PANEL_ID);
    if (existing) {
      existing.remove();
      return;
    }
    showPanel();
  }

  function showPanel() {
    const old = document.getElementById(PANEL_ID);
    if (old) old.remove();

    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Shorts ideas');
    panel.style.cssText = 'position:fixed;right:24px;bottom:72px;width:380px;max-width:calc(100vw - 24px);max-height:70vh;overflow:auto;background:#fff;color:#1f2328;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.3);padding:14px;z-index:2147483647;font:13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;gap:10px;';

    panel.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center">',
      '<strong style="font-size:14px">Shorts ideas</strong>',
      '<button id="si-close" type="button" style="border:1px solid #d0d7de;border-radius:6px;background:#fff;cursor:pointer;padding:4px 8px;font:inherit">Close</button>',
      '</div>',
      '<p id="si-status" style="font-size:12px;color:#57606a;margin:0">Generating...</p>',
      '<div id="si-list" style="display:flex;flex-direction:column;gap:8px"></div>',
      '<button id="si-refresh" type="button" style="padding:7px 10px;border:1px solid #d0d7de;border-radius:8px;background:#f6f8fa;cursor:pointer;font:inherit">Refresh ideas</button>'
    ].join('');

    document.body.appendChild(panel);

    panel.querySelector('#si-close').addEventListener('click', () => panel.remove());

    panel.querySelector('#si-refresh').addEventListener('click', () => {
      panel.querySelector('#si-status').textContent = 'Refreshing...';
      loadIdeas();
    });

    loadIdeas();
  }

  async function loadIdeas() {
    const status = document.getElementById('si-status');
    const list = document.getElementById('si-list');
    if (!status || !list) return;

    try {
      const result = await chrome.runtime.sendMessage({
        type: 'get-ideas',
        channelKey: channelKey(),
        channelTitle: channelTitle(),
        videoTitles: videoTitles()
      });

      if (!result || !result.ok) {
        status.textContent = (result && result.error) || 'Could not load ideas.';
        list.textContent = '';
        return;
      }

      status.textContent = result.cached ? 'Cached ideas' : 'New ideas';
      list.textContent = '';

      for (const idea of result.ideas) {
        const item = document.createElement('div');
        item.style.cssText = 'border:1px solid #d0d7de;border-radius:8px;padding:8px;display:flex;flex-direction:column;gap:4px';

        const title = document.createElement('div');
        title.style.fontWeight = '600';
        title.textContent = idea.title;

        const hook = document.createElement('div');
        hook.style.fontSize = '12px';
        hook.style.color = '#57606a';
        hook.textContent = idea.hook;

        const meta = document.createElement('div');
        meta.style.fontSize = '11px';
        meta.style.color = '#57606a';
        meta.textContent = idea.format + ' · ' + idea.hashtags.join(' ');

        const link = document.createElement('a');
        link.href = idea.searchUrl;
        link.target = '_blank';
        link.rel = 'noopener';
        link.style.fontSize = '12px';
        link.textContent = 'Search on YouTube';

        item.append(title, hook, meta, link);
        list.append(item);
      }
    } catch (err) {
      status.textContent = 'Request failed.';
    }
  }

  function init() {
    ensureButton();
  }

  init();
})();
