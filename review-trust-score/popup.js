// ReviewGuard popup: analyze the current page or pasted reviews.
(function () {
  'use strict';

  const L = window.ReviewGuardLogic;
  const KEY = 'reviewguard';

  const els = {
    analyze: document.getElementById('analyze'),
    pageStatus: document.getElementById('page-status'),
    pasteDetails: document.getElementById('paste-details'),
    paste: document.getElementById('paste'),
    analyzePaste: document.getElementById('analyze-paste'),
    empty: document.getElementById('empty'),
    result: document.getElementById('result'),
    score: document.getElementById('score'),
    label: document.getElementById('label'),
    summary: document.getElementById('summary'),
    flags: document.getElementById('flags'),
    breakdown: document.getElementById('breakdown'),
    status: document.getElementById('status')
  };

  const state = { store: null };

  function setStatus(message) {
    els.status.textContent = message || '';
  }

  function setPageStatus(message) {
    els.pageStatus.textContent = message || '';
  }

  function persist() {
    return chrome.storage.local.set({ [KEY]: state.store });
  }

  function render(result, source) {
    if (!result) {
      els.empty.hidden = false;
      els.result.hidden = true;
      return;
    }

    els.empty.hidden = true;
    els.result.hidden = false;
    els.score.textContent = String(result.score);
    els.score.className = 'score ' + (result.score >= 80 ? 'high' : result.score >= 50 ? 'mixed' : 'low');
    els.label.textContent = result.label;

    const summary = result.summary || {};
    const bits = [result.count + ' review' + (result.count === 1 ? '' : 's')];
    if (summary.averageRating !== null && summary.averageRating !== undefined) {
      bits.push('avg ' + summary.averageRating + '/5');
    }
    bits.push((summary.verifiedCount || 0) + ' verified');
    els.summary.textContent = bits.join(' · ');

    els.flags.textContent = '';
    for (const flag of result.flags || []) {
      const pill = document.createElement('span');
      pill.className = 'pill';
      pill.textContent = flag.label;
      if (flag.detail) pill.title = flag.detail;
      els.flags.append(pill);
    }

    els.breakdown.textContent = '';
    for (const row of result.breakdown || []) {
      const li = document.createElement('li');
      const label = document.createElement('span');
      label.textContent = row.label;
      const points = document.createElement('span');
      points.className = 'points';
      points.textContent = (row.points > 0 ? '+' : '') + row.points;
      li.append(label, points);
      els.breakdown.append(li);
    }

    state.store = { last: { result: result, source: source, at: Date.now() } };
    persist();
  }

  async function analyzePage() {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs && tabs[0];
    if (!tab) {
      setStatus('No active tab.');
      return;
    }

    let data = null;
    try {
      data = await chrome.tabs.sendMessage(tab.id, { type: 'get-reviews' });
    } catch (err) {
      data = null;
    }

    if (!data || !data.reviews || !data.reviews.length) {
      setPageStatus('No structured reviews found on this page. Use paste mode below.');
      els.pasteDetails.open = true;
      return;
    }

    render(L.scoreReviews(data.reviews), 'page');
    setPageStatus('Analyzed ' + data.reviews.length + ' reviews from the page.');
  }

  async function analyzePaste() {
    const reviews = L.parseReviewLines(els.paste.value);
    if (!reviews.length) {
      setStatus('Paste at least one review first.');
      return;
    }
    render(L.scoreReviews(reviews), 'paste');
    setStatus('Analyzed ' + reviews.length + ' pasted reviews.');
  }

  els.analyze.addEventListener('click', analyzePage);
  els.analyzePaste.addEventListener('click', analyzePaste);

  chrome.storage.local.get(KEY).then((data) => {
    const store = data[KEY] || {};
    state.store = store;
    if (store.last && store.last.result) render(store.last.result, store.last.source);
  });
})();
