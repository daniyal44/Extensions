// Pure helpers for review trust scoring, shared by popup/content/tests.
(function (root) {
  'use strict';

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function toTime(value) {
    if (!value) return null;
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  // Lines like "5|2024-01-01|Text here" or plain text lines.
  function parseReviewLines(input) {
    const raw = Array.isArray(input) ? input : String(input || '').split(/\r?\n/);
    const reviews = [];

    for (const line of raw) {
      const text = String(line || '').trim();
      if (!text) continue;

      const parts = text.split('|').map((part) => part.trim());
      const rating = Number(parts[0]);
      const looksRated = parts.length >= 2 && Number.isFinite(rating) && rating >= 1 && rating <= 5;

      if (looksRated) {
        const verified = parts.length >= 4 && String(parts[3]).toLowerCase() === 'true';
        reviews.push({
          rating: rating,
          date: parts[1] || null,
          text: parts.slice(2, parts.length - (verified ? 1 : 0)).join(' | ').trim() || text,
          verified: verified
        });
      } else {
        reviews.push({ rating: null, date: null, text: text, verified: false });
      }
    }

    return reviews;
  }

  function scoreReviews(reviews) {
    const items = (reviews || []).filter((review) => review && typeof review === 'object').map((review, index) => {
      const rating = Number(review.rating);
      return {
        id: review.id || 'r_' + index,
        text: String(review.text || ''),
        rating: Number.isFinite(rating) ? rating : null,
        verified: review.verified === true,
        time: toTime(review.date)
      };
    });

    const breakdown = [];
    const flags = [];
    let score = 100;

    const add = (label, points, detail) => {
      score += points;
      breakdown.push({ label: label, points: points, detail: detail || '' });
      if (points < 0) flags.push({ label: label, detail: detail || '' });
    };

    if (!items.length) {
      return {
        score: 0,
        label: 'No reviews',
        count: 0,
        breakdown: [],
        flags: [{ label: 'No reviews to analyze', detail: '' }],
        summary: { averageRating: null, verifiedCount: 0, duplicateCount: 0, shortCount: 0 }
      };
    }

    // Duplicate text
    const seen = new Map();
    const duplicates = new Set();
    items.forEach((item, index) => {
      const key = normalizeText(item.text);
      if (!key) return;
      if (seen.has(key)) duplicates.add(index);
      else seen.set(key, index);
    });
    const duplicateCount = duplicates.size;
    if (duplicateCount) {
      add('Duplicate review text', -8 * Math.min(duplicateCount, 10), duplicateCount + ' duplicate(s)');
    }

    // Very short reviews
    const shortCount = items.filter((item) => item.text.length > 0 && item.text.length < 40).length;
    if (shortCount) add('Very short reviews', -3 * Math.min(shortCount, 10), shortCount + ' under 40 characters');

    // Ratings
    const ratings = items.map((item) => item.rating).filter((rating) => Number.isFinite(rating));
    if (ratings.length >= 3 && new Set(ratings).size === 1) {
      add('Uniform ratings', -15, 'All ' + ratings.length + ' rated reviews have ' + ratings[0] + ' stars');
    }

    const fives = ratings.filter((rating) => rating === 5).length;
    if (ratings.length >= 4 && fives / ratings.length >= 0.9) {
      add('Suspicious 5-star ratio', -15, Math.round((fives / ratings.length) * 100) + '% five-star');
    }

    // Timing
    const times = items.map((item) => item.time).filter((time) => Number.isFinite(time)).sort((a, b) => a - b);
    if (times.length >= 5) {
      const spanDays = (times[times.length - 1] - times[0]) / 86400000;
      if (spanDays <= 1) {
        add('Reviews clustered in one day', -15, times.length + ' reviews within 24h');
      } else if (spanDays <= 7) {
        const within = times.filter((time) => time - times[0] <= 86400000).length;
        if (within >= 4) add('Burst of reviews in first day', -8, within + ' reviews in 24h');
      }
    }

    // Verification
    const verifiedCount = items.filter((item) => item.verified).length;
    if (items.length >= 4 && verifiedCount === 0) {
      add('No verified purchases', -10, items.length + ' reviews, none verified');
    }

    score = Math.max(0, Math.min(100, Math.round(score)));

    let label = 'Low trust';
    if (score >= 80) label = 'High trust';
    else if (score >= 50) label = 'Mixed trust';

    const numericRatings = ratings.filter((rating) => Number.isFinite(rating));
    const averageRating = numericRatings.length
      ? Math.round((numericRatings.reduce((sum, rating) => sum + rating, 0) / numericRatings.length) * 10) / 10
      : null;

    return {
      score: score,
      label: label,
      count: items.length,
      breakdown: breakdown,
      flags: flags,
      summary: {
        averageRating: averageRating,
        verifiedCount: verifiedCount,
        duplicateCount: duplicateCount,
        shortCount: shortCount
      }
    };
  }

  const api = {
    normalizeText: normalizeText,
    toTime: toTime,
    parseReviewLines: parseReviewLines,
    scoreReviews: scoreReviews
  };

  root.ReviewGuardLogic = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
