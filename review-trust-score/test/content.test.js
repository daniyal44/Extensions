const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const EXT = path.join(__dirname, '..');
const contentSrc = fs.readFileSync(path.join(EXT, 'content.js'), 'utf8');

function runPage(html) {
  delete globalThis.__reviewGuardLoaded;
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://shop.example/product/1' });
  const { window } = dom;
  let listener = null;
  window.chrome = {
    runtime: { onMessage: { addListener: (fn) => { listener = fn; } } }
  };
  window.eval(contentSrc);
  let response = null;
  listener({ type: 'get-reviews' }, {}, (res) => { response = res; });
  return response;
}

test('extracts reviews and aggregate rating from JSON-LD', () => {
  const html = `<!doctype html><html><head>
    <script type="application/ld+json">
      {"@context":"https://schema.org","@graph":[
        {"@type":"Product","name":"Cable"},
        {"@type":"AggregateRating","ratingValue":4.2,"reviewCount":120,
         "review":[{"@type":"Review","reviewBody":"Works great and lasts long.","datePublished":"2024-01-02","ratingValue":5},
                   {"@type":"Review","reviewBody":"Shipping was slow but the item is fine.","datePublished":"2024-02-03","ratingValue":4}]}
      ]}
    </script>
  </head><body></body></html>`;

  const result = runPage(html);
  assert.equal(result.reviews.length, 2);
  assert.equal(result.reviews[0].rating, 5);
  assert.equal(result.reviews[0].text, 'Works great and lasts long.');
  assert.equal(result.aggregate.ratingValue, '4.2');
  assert.equal(result.aggregate.reviewCount, '120');
});

test('returns null when the page has no reviews', () => {
  const html = `<!doctype html><html><head>
    <script type="application/ld+json">{"@type":"Product","name":"Cable","offers":{"price":9}}</script>
  </head><body></body></html>`;

  assert.equal(runPage(html), null);
});
