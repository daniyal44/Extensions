// WishCollector content script: reads product data from the current page.
(() => {
  'use strict';

  if (globalThis.__wishCollectorLoaded) return;
  globalThis.__wishCollectorLoaded = true;

  function metaContent(selector) {
    const el = document.querySelector(selector);
    if (!el) return '';
    return (el.getAttribute('content') || '').trim();
  }

  function jsonLdProducts() {
    const products = [];
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      let data;
      try {
        data = JSON.parse(script.textContent || '');
      } catch (err) {
        continue;
      }
      const nodes = Array.isArray(data) ? data : [data];
      for (const node of nodes) {
        const graph = node && node['@graph'] ? node['@graph'] : [node];
        for (const candidate of graph) {
          if (candidate && candidate['@type'] === 'Product') products.push(candidate);
        }
      }
    }
    return products;
  }

  function extractProduct() {
    const products = jsonLdProducts();
    const product = products[0] || {};
    const offers = product.offers || {};

    const price = offers.price !== undefined && offers.price !== null
      ? offers.price
      : metaContent('meta[property="product:price:amount"]');

    return {
      title: (metaContent('meta[property="og:title"]') || product.name || document.title || '').slice(0, 300),
      image: (product.image || metaContent('meta[property="og:image"]') || '').slice(0, 2000),
      price: price !== undefined && price !== null ? String(price) : '',
      currency: String(offers.priceCurrency || metaContent('meta[property="product:price:currency"]') || '').slice(0, 3),
      url: location.href,
      site: metaContent('meta[property="og:site_name"]') || location.hostname
    };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'get-product') {
      sendResponse(extractProduct());
      return false;
    }
    return false;
  });
})();
