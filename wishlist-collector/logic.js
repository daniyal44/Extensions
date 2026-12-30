// Pure helpers shared by the popup, the content script and the node tests.
(function (root) {
  'use strict';

  function newId() {
    if (root.crypto && typeof root.crypto.randomUUID === 'function') return root.crypto.randomUUID();
    return 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // Accepts "1299", "$1,299.00", "€45,50", "1.234,56". Returns a non-negative number or null.
  function parsePrice(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number') return Number.isFinite(value) && value >= 0 ? value : null;

    let text = String(value).replace(/[^0-9.,-]/g, '');
    if (!text) return null;

    const lastComma = text.lastIndexOf(',');
    const lastDot = text.lastIndexOf('.');
    let normalized = text;

    if (lastComma > -1 && lastDot > -1) {
      normalized = lastComma > lastDot ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '');
    } else if (lastComma > -1) {
      normalized = text.split(',').length > 2 ? text.replace(/,/g, '') : text.replace(',', '.');
    } else if (lastDot > -1) {
      normalized = text.split('.').length > 2 ? text.replace(/\./g, '') : text;
    }

    const number = Number(normalized);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }

  function normalizeItem(input) {
    const source = input || {};
    const title = String(source.title || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!title) return { ok: false, error: 'Product title is required.' };

    const price = parsePrice(source.price);
    const rawPrice = source.price === undefined || source.price === null ? '' : String(source.price).trim();
    if (rawPrice && price === null) return { ok: false, error: 'Enter a valid price, e.g. 1299 or 1,299.00.' };

    const url = String(source.url || '').slice(0, 2000);
    if (url && !/^https?:\/\//i.test(url)) return { ok: false, error: 'URL must start with http:// or https://' };

    const image = String(source.image || '').slice(0, 2000);
    if (image && !/^https?:\/\//i.test(image)) return { ok: false, error: 'Image URL must start with http:// or https://' };

    const list = String(source.list || '').trim().slice(0, 40) || 'Default';

    return {
      ok: true,
      item: {
        id: newId(),
        title: title,
        price: price,
        currency: String(source.currency || '').slice(0, 3).toUpperCase(),
        image: image,
        url: url,
        site: String(source.site || '').slice(0, 100),
        list: list,
        note: String(source.note || '').trim().slice(0, 200),
        createdAt: Date.now()
      }
    };
  }

  function addItem(items, item) {
    return (items || []).concat(item);
  }

  function removeItem(items, id) {
    return (items || []).filter((item) => item.id !== id);
  }

  function moveItem(items, id, list) {
    return (items || []).map((item) => (item.id === id ? Object.assign({}, item, { list: list }) : item));
  }

  function filterByList(items, list) {
    if (!list || list === 'All') return items || [];
    return (items || []).filter((item) => item.list === list);
  }

  function sortItems(items, mode) {
    const list = (items || []).slice();
    if (mode === 'price-asc') {
      return list.sort((a, b) => (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0) || (a.price || 0) - (b.price || 0));
    }
    if (mode === 'price-desc') {
      return list.sort((a, b) => (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0) || (b.price || 0) - (a.price || 0));
    }
    if (mode === 'title') {
      return list.sort((a, b) => a.title.localeCompare(b.title));
    }
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }

  function formatPrice(price, currency) {
    if (price === null || price === undefined) return 'No price';
    return price.toFixed(2) + (currency ? ' ' + currency : '');
  }

  const api = {
    newId: newId,
    parsePrice: parsePrice,
    normalizeItem: normalizeItem,
    addItem: addItem,
    removeItem: removeItem,
    moveItem: moveItem,
    filterByList: filterByList,
    sortItems: sortItems,
    formatPrice: formatPrice
  };

  root.WishCollectorLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
