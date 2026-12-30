importScripts('logic.js');

const L = globalThis.MdPreviewLogic;

async function render(message) {
  const markdown = String(message.markdown || '');
  return {
    ok: true,
    html: L.markdownToHtml(markdown),
    stats: {
      words: L.wordCount(markdown),
      readingMinutes: L.readingTime(markdown)
    }
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message) return false;
  if (message.type === 'render') {
    render(message).then(sendResponse).catch((err) => sendResponse({ ok: false, error: (err && err.message) || String(err) }));
    return true;
  }
  return false;
});
