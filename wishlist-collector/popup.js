// WishCollector popup: add products (manual or from the current page), organize lists.
(function () {
  'use strict';

  const L = window.WishCollectorLogic;
  const KEY = 'wishcollector';

  const els = {
    capture: document.getElementById('capture'),
    form: document.getElementById('add-form'),
    title: document.getElementById('title'),
    price: document.getElementById('price'),
    currency: document.getElementById('currency'),
    image: document.getElementById('image'),
    note: document.getElementById('note'),
    newList: document.getElementById('new-list'),
    addList: document.getElementById('add-list'),
    filter: document.getElementById('filter'),
    list: document.getElementById('list'),
    itemList: document.getElementById('item-list'),
    itemEmpty: document.getElementById('item-empty'),
    itemCount: document.getElementById('item-count'),
    status: document.getElementById('status')
  };

  const state = {
    data: { items: [], lists: ['Default'] },
    filter: 'All',
    captured: null
  };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function persist() {
    return chrome.storage.local.set({ [KEY]: state.data });
  }

  function renderListSelects() {
    const previousList = els.list.value;
    const previousFilter = state.filter && state.data.lists.indexOf(state.filter) !== -1 ? state.filter : 'All';

    const options = ['All'].concat(state.data.lists);
    els.filter.innerHTML = '';
    for (const name of options) {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      els.filter.appendChild(option);
    }
    els.filter.value = previousFilter && options.indexOf(previousFilter) !== -1 ? previousFilter : 'All';

    els.list.innerHTML = '';
    for (const name of state.data.lists) {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      els.list.appendChild(option);
    }
    els.list.value = previousList && state.data.lists.indexOf(previousList) !== -1 ? previousList : state.data.lists[0];
  }

  function renderItems() {
    els.itemList.textContent = '';
    const items = L.sortItems(L.filterByList(state.data.items, state.filter), 'newest');
    els.itemCount.textContent = items.length ? '(' + items.length + ')' : '';
    els.itemEmpty.hidden = items.length > 0;

    for (const item of items) {
      const li = document.createElement('li');
      li.className = 'item';

      if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        img.loading = 'lazy';
        li.append(img);
      } else {
        const spacer = document.createElement('div');
        spacer.setAttribute('aria-hidden', 'true');
        li.append(spacer);
      }

      const info = document.createElement('div');
      info.className = 'info';
      const title = document.createElement('div');
      title.className = 'title';
      if (item.url) {
        const link = document.createElement('a');
        link.href = item.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = item.title;
        title.append(link);
      } else {
        title.textContent = item.title;
      }
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = [
        L.formatPrice(item.price, item.currency),
        item.list,
        item.site || ''
      ].filter(Boolean).join(' · ');
      info.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'actions';

      const move = document.createElement('select');
      move.dataset.act = 'move';
      move.dataset.id = item.id;
      move.setAttribute('aria-label', 'Move ' + item.title + ' to another list');
      for (const name of state.data.lists) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        if (name === item.list) option.selected = true;
        move.appendChild(option);
      }

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'secondary';
      del.dataset.act = 'delete';
      del.dataset.id = item.id;
      del.textContent = 'Delete';
      del.setAttribute('aria-label', 'Delete ' + item.title);

      actions.append(move, del);
      li.append(info, actions);
      els.itemList.append(li);
    }
  }

  function render() {
    renderListSelects();
    renderItems();
  }

  async function captureCurrentPage() {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || typeof tab.id !== 'number') {
      setStatus('No active tab found.');
      return;
    }

    let result;
    try {
      result = await chrome.tabs.sendMessage(tab.id, { type: 'get-product' });
    } catch (err) {
      setStatus('Cannot read that page. Fill the form manually.');
      return;
    }

    if (!result || !result.title) {
      setStatus('No product info on this page. Fill the form manually.');
      return;
    }

    state.captured = result;
    els.title.value = result.title || '';
    els.price.value = result.price || '';
    els.currency.value = result.currency || '';
    els.image.value = result.image || '';
    setStatus('Page filled. Check the details and add it.');
  }

  els.capture.addEventListener('click', captureCurrentPage);

  els.form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const result = L.normalizeItem({
      title: els.title.value,
      price: els.price.value,
      currency: els.currency.value,
      image: els.image.value,
      list: els.list.value,
      note: els.note.value,
      url: state.captured ? state.captured.url : '',
      site: state.captured ? state.captured.site : ''
    });
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    state.data.items = L.addItem(state.data.items, result.item);
    if (state.data.lists.indexOf(result.item.list) === -1) state.data.lists.push(result.item.list);
    await persist();
    els.title.value = '';
    els.price.value = '';
    els.image.value = '';
    els.note.value = '';
    state.captured = null;
    render();
    setStatus('Added to "' + result.item.list + '".');
  });

  els.addList.addEventListener('click', async () => {
    const name = els.newList.value.trim().slice(0, 40);
    if (!name) {
      setStatus('Type a list name first.');
      return;
    }
    if (state.data.lists.indexOf(name) !== -1) {
      setStatus('That list already exists.');
      return;
    }
    state.data.lists.push(name);
    await persist();
    els.newList.value = '';
    state.filter = name;
    render();
    setStatus('List created: ' + name + '.');
  });

  els.filter.addEventListener('change', () => {
    state.filter = els.filter.value;
    renderItems();
  });

  els.itemList.addEventListener('change', (event) => {
    const select = event.target.closest('select[data-act="move"]');
    if (!select) return;
    state.data.items = L.moveItem(state.data.items, select.dataset.id, select.value);
    persist().then(() => {
      renderItems();
      setStatus('Moved to "' + select.value + '".');
    });
  });

  els.itemList.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-act="delete"]');
    if (!btn) return;
    state.data.items = L.removeItem(state.data.items, btn.dataset.id);
    persist().then(() => {
      renderItems();
      setStatus('Item deleted.');
    });
  });

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    state.data = {
      items: Array.isArray(store.items) ? store.items : [],
      lists: Array.isArray(store.lists) && store.lists.length ? store.lists : ['Default']
    };
    state.filter = 'All';
    render();
  });
})();
