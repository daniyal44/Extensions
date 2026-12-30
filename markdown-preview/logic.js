// Pure helpers for a small, safe Markdown renderer.
(function (root) {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    const raw = String(url || '').trim();
    if (!raw) return '';
    if (/^(javascript|data|vbscript):/i.test(raw)) return '#';
    return escapeHtml(raw);
  }

  function slugify(text) {
    const slug = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    return slug || 'section';
  }

  function inlineMarkdown(text) {
    let html = escapeHtml(text);

    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) =>
      '<img src="' + safeUrl(url) + '" alt="' + escapeHtml(alt) + '">');
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) =>
      '<a href="' + safeUrl(url) + '">' + label + '</a>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
    return html;
  }

  function splitCells(row) {
    return row
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());
  }

  function tryParseTable(lines, index) {
    if (index + 1 >= lines.length) return null;
    const left = lines[index].trim();
    const separator = lines[index + 1].trim();
    if (!left.includes('|') || !separator.includes('|')) return null;
    if (!/^[\s|:\-]+$/.test(separator)) return null;

    const headers = splitCells(left);
    const rows = [];
    let i = index + 2;
    while (i < lines.length && lines[i].trim() && lines[i].trim().includes('|')) {
      rows.push(splitCells(lines[i]));
      i += 1;
    }

    const thead = '<thead><tr>' + headers.map((cell) => '<th>' + inlineMarkdown(cell) + '</th>').join('') + '</tr></thead>';
    const tbody = rows.length
      ? '<tbody>' + rows.map((row) => '<tr>' + row.map((cell) => '<td>' + inlineMarkdown(cell) + '</td>').join('') + '</tr>').join('') + '</tbody>'
      : '';

    return { html: '<table>' + thead + tbody + '</table>', next: i };
  }

  function tryParseList(lines, index) {
    const first = lines[index].trim();
    const ordered = /^\d+[.)]\s+/.test(first);
    if (!ordered && !/^[-*+]\s+/.test(first)) return null;

    const items = [];
    let i = index;
    while (i < lines.length) {
      const line = lines[i].trim();
      const match = ordered ? line.match(/^(\d+)[.)]\s+(.*)$/) : line.match(/^[-*+]\s+(.*)$/);
      if (!match) break;
      const text = ordered ? match[2] : match[1];
      items.push('<li>' + inlineMarkdown(text) + '</li>');
      i += 1;
    }

    const list = (ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>');
    return { html: list, next: i };
  }

  function markdownToHtml(markdown) {
    const lines = String(markdown || '').replace(/\r\n?/g, '\n').split('\n');
    const html = [];
    const paragraph = [];
    let i = 0;

    const flushParagraph = () => {
      if (paragraph.length) {
        html.push('<p>' + inlineMarkdown(paragraph.join(' ')) + '</p>');
        paragraph.length = 0;
      }
    };

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        flushParagraph();
        i += 1;
        continue;
      }

      if (/^```/.test(line)) {
        flushParagraph();
        const language = line.slice(3).trim();
        const codeLines = [];
        i += 1;
        while (i < lines.length && !/^```/.test(lines[i])) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length) i += 1;
        const cls = language ? ' class="language-' + escapeHtml(language) + '"' : '';
        html.push('<pre><code' + cls + '>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
        continue;
      }

      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        flushParagraph();
        const level = heading[1].length;
        const text = heading[2].trim();
        html.push('<h' + level + ' id="' + slugify(text) + '">' + inlineMarkdown(text) + '</h' + level + '>');
        i += 1;
        continue;
      }

      if (/^---+$/.test(line.trim())) {
        flushParagraph();
        html.push('<hr>');
        i += 1;
        continue;
      }

      if (/^>\s?/.test(line)) {
        flushParagraph();
        const quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^>\s?/, ''));
          i += 1;
        }
        html.push('<blockquote>' + markdownToHtml(quote.join('\n')) + '</blockquote>');
        continue;
      }

      const table = tryParseTable(lines, i);
      if (table) {
        flushParagraph();
        html.push(table.html);
        i = table.next;
        continue;
      }

      const list = tryParseList(lines, i);
      if (list) {
        flushParagraph();
        html.push(list.html);
        i = list.next;
        continue;
      }

      paragraph.push(line.trim());
      i += 1;
    }

    flushParagraph();
    return html.join('\n');
  }

  function wordCount(markdown) {
    return String(markdown || '').trim().split(/\s+/).filter(Boolean).length;
  }

  function readingTime(markdown) {
    return Math.max(1, Math.ceil(wordCount(markdown) / 200));
  }

  const api = {
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    slugify: slugify,
    inlineMarkdown: inlineMarkdown,
    markdownToHtml: markdownToHtml,
    wordCount: wordCount,
    readingTime: readingTime
  };

  root.MdPreviewLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
