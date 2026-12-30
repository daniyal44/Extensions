// ReviewGuard content script: reads reviews from JSON-LD.
(() => {
  'use strict';

  if (globalThis.__reviewGuardLoaded) return;
  globalThis.__reviewGuardLoaded = true;

  function parseJsonLd() {
    const data = [];
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      try {
        data.push(JSON.parse(script.textContent || ''));
      } catch (err) {
        // ignore malformed blocks
      }
    }
    return data;
  }

  function walk(node, reviews, aggregates) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((item) => walk(item, reviews, aggregates));
      return;
    }

    const type = node['@type'];
    const types = Array.isArray(type) ? type : [type];

    if (types.includes('Review')) reviews.push(node);
    if (types.includes('AggregateRating')) aggregates.push(node);

    for (const key of ['@graph', 'review', 'itemReviewed', 'author', 'offers', 'mainEntity']) {
      if (node[key]) walk(node[key], reviews, aggregates);
    }
  }

  function toReview(node) {
    const rawRating = node.ratingValue;
    const rating = Number(rawRating);
    const author = typeof node.author === 'string' ? node.author : (node.author && node.author.name) || '';

    return {
      rating: Number.isFinite(rating) ? rating : null,
      text: String(node.reviewBody || node.description || '').slice(0, 4000),
      date: node.datePublished || null,
      verified: false,
      author: String(author).slice(0, 100)
    };
  }

  function extract() {
    const reviews = [];
    const aggregates = [];

    for (const data of parseJsonLd()) walk(data, reviews, aggregates);

    const clean = reviews
      .map(toReview)
      .filter((review) => review.text || Number.isFinite(review.rating));

    if (!clean.length) return null;

    const aggregate = aggregates[0] || null;
    return {
      reviews: clean.slice(0, 200),
      aggregate: aggregate ? {
        ratingValue: aggregate.ratingValue !== undefined ? String(aggregate.ratingValue) : null,
        reviewCount: aggregate.reviewCount !== undefined ? String(aggregate.reviewCount) : (aggregate.ratingCount !== undefined ? String(aggregate.ratingCount) : null)
      } : null
    };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message && message.type === 'get-reviews') {
      sendResponse(extract());
      return false;
    }
    return false;
  });
})();
