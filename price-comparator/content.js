// PriceScout content script: detects the product on the current page.
(() => {
  'use strict';

  if (globalThis.__priceScoutLoaded) return;
  globalThis.__priceScoutLoaded = true;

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
    const product = jsonLdProducts()[0];
    if (!product) return null;

    const offers = product.offers || {};
    const price = offers.price;
    if (price === undefined || price === null || price === '') return null;

    return {
      title: String(product.name || document.title || '').slice(0, 300),
      brand: String((product.brand && product.brand.name) || product.brand || '').slice(0, 100),
      model: String(product.sku || product.mpn || '').slice(0, 200),
      price: String(price),
      currency: String(offers.priceCurrency || 'USD').slice(0, 3),
      url: location.href,
      site: location.hostname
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
