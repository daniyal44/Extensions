const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('escapeHtml escapes the five HTML-sensitive characters', () => {
  assert.equal(L.escapeHtml('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

test('safeUrl blocks dangerous schemes and passes safe URLs through', () => {
  assert.equal(L.safeUrl('javascript:alert(1)'), '#');
  assert.equal(L.safeUrl('data:text/html,<script>'), '#');
  assert.equal(L.safeUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(L.safeUrl(''), '');
});

test('inlineMarkdown handles bold, italic, code and links', () => {
  assert.ok(L.inlineMarkdown('**bold**').includes('<strong>bold</strong>'));
  assert.ok(L.inlineMarkdown('*italic*').includes('<em>italic</em>'));
  assert.ok(L.inlineMarkdown('`code`').includes('<code>code</code>'));
  assert.ok(L.inlineMarkdown('[text](https://example.com)').includes('<a href="https://example.com">text</a>'));
});

test('headings get a slug id', () => {
  const html = L.markdownToHtml('## Hello World!');
  assert.ok(html.includes('<h2 id="hello-world">Hello World!</h2>'));
});

test('fenced code blocks are escaped and tagged with the language', () => {
  const html = L.markdownToHtml('```js\nconst a = 1 < 2;\n```');
  assert.ok(html.includes('<pre><code class="language-js">'));
  assert.ok(html.includes('const a = 1 &lt; 2;'));
  assert.ok(!html.includes('< 2'));
});

test('tables render thead/tbody and skip the separator row', () => {
  const html = L.markdownToHtml('| A | B |\n| --- | --- |\n| 1 | 2 |');
  assert.ok(html.includes('<table>'));
  assert.ok(html.includes('<thead><tr><th>A</th><th>B</th></tr></thead>'));
  assert.ok(html.includes('<tbody><tr><td>1</td><td>2</td></tr></tbody>'));
  assert.ok(!html.includes('---'));
});

test('lists, blockquotes and hr render as blocks', () => {
  const html = L.markdownToHtml('- a\n- b\n\n> quote\n\n---');
  assert.ok(html.includes('<ul><li>a</li><li>b</li></ul>'));
  assert.ok(html.includes('<blockquote><p>quote</p></blockquote>'));
  assert.ok(html.includes('<hr>'));
});

test('raw HTML in markdown is escaped', () => {
  const html = L.markdownToHtml('<script>alert(1)</script>');
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
});

test('wordCount and readingTime are reasonable', () => {
  assert.equal(L.wordCount('one two three'), 3);
  assert.equal(L.wordCount(''), 0);
  assert.equal(L.readingTime(''), 1);
  assert.ok(L.readingTime('word '.repeat(400)) >= 2);
});
