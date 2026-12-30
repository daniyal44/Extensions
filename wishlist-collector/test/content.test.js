const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

function runPage(html) {
  delete globalThis.__wishCollectorLoaded;
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://shop.example/product/1' });
  const { window } = dom;
  let listener = null;
  window.chrome = {
    runtime: {
      onMessage: {
        addListener: (fn) => { listener = fn; }
      }
    }
  };
  window.eval(contentSrc);
  let response = null;
  listener({ type: 'get-product' }, {}, (res) => { response = res; });
  return response;
}

test('extracts a product from JSON-LD and og:image', () => {
  const html = `<!doctype html><html><head>
    <meta property="og:image" content="https://cdn.example/shirt.jpg">
    <meta property="og:site_name" content="Shop">
    <script type="application/ld+json">
      {"@context":"https://schema.org","@type":"Product","name":"Cotton Shirt",
       "image":"https://cdn.example/shirt-2.jpg",
       "offers":{"price":24.5,"priceCurrency":"USD"}}
    </script>
  </head><body></body></html>`;

  const product = runPage(html);
  assert.equal(product.title, 'Cotton Shirt');
  assert.equal(product.price, '24.5');
  assert.equal(product.currency, 'USD');
  assert.equal(product.image, 'https://cdn.example/shirt-2.jpg');
  assert.equal(product.url, 'https://shop.example/product/1');
  assert.equal(product.site, 'Shop');
});

test('falls back to meta tags and the page title without JSON-LD', () => {
  const html = `<!doctype html><html><head>
    <title>Fallback Page</title>
    <meta property="og:title" content="Meta Title">
    <meta property="og:image" content="https://cdn.example/meta.jpg">
  </head><body></body></html>`;

  const product = runPage(html);
  assert.equal(product.title, 'Meta Title');
  assert.equal(product.price, '');
  assert.equal(product.url, 'https://shop.example/product/1');
});

test('ignores malformed JSON-LD and still returns page data', () => {
  const html = `<!doctype html><html><head>
    <title>Broken Data</title>
    <script type="application/ld+json">{not json}</script>
  </head><body></body></html>`;

  const product = runPage(html);
  assert.equal(product.title, 'Broken Data');
  assert.equal(product.price, '');
});
