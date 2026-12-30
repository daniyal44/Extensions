// MdPreview dashboard: edit markdown and render it locally.
(async function () {
  'use strict';

  const L = window.MdPreviewLogic;

  const els = {
    editor: document.getElementById('editor'),
    preview: document.getElementById('preview'),
    status: document.getElementById('status'),
    wordCount: document.getElementById('word-count'),
    sample: document.getElementById('sample'),
    clear: document.getElementById('clear'),
    copyHtml: document.getElementById('copy-html'),
    downloadHtml: document.getElementById('download-html')
  };

  const SAMPLE = [
    '# Hello Markdown',
    '',
    'This is a **bold** and *italic* line with a [link](https://example.com).',
    '',
    '```js',
    'console.log("hello");',
    '```',
    '',
    '| Feature | Status |',
    '| --- | --- |',
    '| Tables | Works |',
    '| Code | Works |',
    '',
    '- First item',
    '- Second item',
    '',
    '> A quote line.',
    ''
  ].join('\n');

  let currentHtml = '';
  let debounceId = null;

  async function render() {
    const result = await chrome.runtime.sendMessage({ type: 'render', markdown: els.editor.value });
    if (!result || !result.ok) {
      els.status.textContent = (result && result.error) || 'Render failed.';
      return;
    }

    currentHtml = result.html;
    els.preview.innerHTML = result.html || '<p class="placeholder">Nothing to preview yet.</p>';
    els.wordCount.textContent = result.stats.words + ' words \u00b7 ~' + result.stats.readingMinutes + ' min read';
    els.status.textContent = els.editor.value.trim() ? '' : 'Start typing or load a sample.';
  }

  els.editor.addEventListener('input', () => {
    clearTimeout(debounceId);
    debounceId = setTimeout(render, 200);
  });

  els.sample.addEventListener('click', () => {
    els.editor.value = SAMPLE;
    render();
  });

  els.clear.addEventListener('click', () => {
    els.editor.value = '';
    render();
  });

  els.copyHtml.addEventListener('click', async () => {
    if (!currentHtml) return;
    try {
      await navigator.clipboard.writeText(currentHtml);
      els.status.textContent = 'HTML copied.';
    } catch (err) {
      els.status.textContent = 'Copy failed.';
    }
  });

  els.downloadHtml.addEventListener('click', () => {
    if (!currentHtml) return;
    const blob = new Blob([currentHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'preview.html';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    els.status.textContent = 'HTML downloaded.';
  });

  els.editor.value = SAMPLE;
  await render();
})();
