const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

function runPage(html) {
  delete globalThis.__priceScoutLoaded;
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://shop.example/product/1' });
  const { window } = dom;
  let listener = null;
  window.chrome = {
    runtime: { onMessage: { addListener: (fn) => { listener = fn; } } }
  };
  window.eval(contentSrc);
  let response = null;
  listener({ type: 'get-product' }, {}, (res) => { response = res; });
  return response;
}

test('extracts title, brand, price and currency from JSON-LD', () => {
  const html = `<!doctype html><html><head>
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"Cotton Shirt",
       "brand":{"@type":"Brand","name":"Acme"},"sku":"SHIRT-1",
       "offers":{"price":24.5,"priceCurrency":"USD"}}
    </script>
  </head><body></body></html>`;

  const product = runPage(html);
  assert.equal(product.title, 'Cotton Shirt');
  assert.equal(product.brand, 'Acme');
  assert.equal(product.model, 'SHIRT-1');
  assert.equal(product.price, '24.5');
  assert.equal(product.currency, 'USD');
  assert.equal(product.url, 'https://shop.example/product/1');
});

test('returns null when there is no priced product', () => {
  const none = runPage('<!doctype html><html><head><title>Just a page</title></head><body></body></html>');
  assert.equal(none, null);

  const free = runPage(`<!doctype html><html><head>
    <script type="application/ld+json">{"@type":"Product","name":"Free item","offers":{}}</script>
  </head><body></body></html>`);
  assert.equal(free, null);
});
