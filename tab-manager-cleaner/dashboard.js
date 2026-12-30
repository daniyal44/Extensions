// TabSweep dashboard: list, filter, sort and close tabs.
(async function () {
  'use strict';

  const L = window.TabSweepLogic;

  const els = {
    closeDuplicates: document.getElementById('close-duplicates'),
    closeOthers: document.getElementById('close-others'),
    closeRight: document.getElementById('close-right'),
    closeQuery: document.getElementById('close-query'),
    refresh: document.getElementById('refresh'),
    filter: document.getElementById('filter'),
    sort: document.getElementById('sort'),
    summary: document.getElementById('summary'),
    status: document.getElementById('status'),
    list: document.getElementById('list')
  };

  let tabs = [];
  let activeId = null;

  async function load() {
    let result;
    try {
      result = await chrome.runtime.sendMessage({ type: 'list-tabs' });
    } catch (err) {
      els.status.textContent = 'Request failed.';
      return;
    }

    if (!result || !result.ok) {
      els.status.textContent = (result && result.error) || 'Could not load tabs.';
      return;
    }

    tabs = result.tabs || [];
    activeId = tabs.find((tab) => tab.active) ? tabs.find((tab) => tab.active).id : null;
    render();
  }

  function visibleTabs() {
    const query = els.filter.value.trim().toLowerCase();
    const sorted = L.sortTabs(tabs, els.sort.value);
    if (!query) return sorted;
    return sorted.filter((tab) => ((tab.title || '') + ' ' + (tab.url || '')).toLowerCase().includes(query));
  }

  function render() {
    const rows = visibleTabs();
    els.list.textContent = '';

    if (!rows.length) {
      const empty = document.createElement('tr');
      const cell = document.createElement('td');
      cell.colSpan = 3;
      cell.className = 'empty';
      cell.textContent = tabs.length ? 'No tabs match the filter.' : 'No tabs found.';
      empty.append(cell);
      els.list.append(empty);
    } else {
      for (const tab of rows) {
        const row = document.createElement('tr');

        const titleCell = document.createElement('td');
        const title = document.createElement('div');
        title.className = 'title';
        title.textContent = tab.title || '(untitled)';
        if (tab.active) {
          const active = document.createElement('span');
          active.className = 'active-tag';
          active.textContent = 'active';
          title.append(active);
        }
        titleCell.append(title);

        const urlCell = document.createElement('td');
        const url = document.createElement('div');
        url.className = 'url-cell';
        url.textContent = L.clipUrl(tab.url, 90);
        const domain = document.createElement('span');
        domain.className = 'domain';
        domain.textContent = L.domainOf(tab.url);
        urlCell.append(url, domain);

        const actionCell = document.createElement('td');
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'close-row';
        close.textContent = 'Close';
        close.addEventListener('click', () => closeIds([tab.id]));
        actionCell.append(close);

        row.append(titleCell, urlCell, actionCell);
        els.list.append(row);
      }
    }

    const summary = L.summarizeTabs(tabs);
    const domainCount = Object.keys(summary.domains).length;
    els.summary.textContent = tabs.length + ' tabs \u00b7 ' + domainCount + ' domains \u00b7 ' + summary.duplicates + ' duplicate' + (summary.duplicates === 1 ? '' : 's');
    els.status.textContent = rows.length + ' shown';
  }

  async function closeIds(ids) {
    if (!ids.length) return;
    const result = await chrome.runtime.sendMessage({ type: 'close-tabs', ids: ids });
    if (result && result.ok) await load();
    else els.status.textContent = (result && result.error) || 'Could not close tabs.';
  }

  els.closeDuplicates.addEventListener('click', () => closeIds(L.idsToClose(tabs, { mode: 'duplicates' })));
  els.closeOthers.addEventListener('click', () => closeIds(L.idsToClose(tabs, { mode: 'others', activeId: activeId })));
  els.closeRight.addEventListener('click', () => closeIds(L.idsToClose(tabs, { mode: 'right', activeId: activeId })));
  els.closeQuery.addEventListener('click', () => closeIds(L.idsToClose(tabs, { mode: 'query', query: els.filter.value })));
  els.refresh.addEventListener('click', load);
  els.filter.addEventListener('input', render);
  els.sort.addEventListener('change', render);

  await load();
})();
