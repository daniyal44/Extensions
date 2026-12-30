/**
 * Contact Scraper — content script.
 *
 * Reads public contact details from the current page: emails, phone numbers,
 * and business listing fields (name, location, rating/review count, ranking and
 * visibility). It stays conservative about phone numbers so account numbers,
 * dates and prices are not exported as phones.
 */
(function () {
  "use strict";

  const EMAIL_RE = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
  const PHONE_CANDIDATE_RE =
    /(?<![\d])(?:\+\d{1,3}[ \t.\-]?)?(?:\(\d{1,4}\)[ \t.\-]?)?(?:\d{2,4}[ \t.\-]?){2,4}(?!\d)/g;
  const BLOCKED_LABEL_RE =
    /\b(?:ref|reference|order|invoice|account|acct|id|code|zip|postal|zipcode|sku)\b[ \t.\-:]*$/i;
  const MAX_LISTINGS = 50;

  function cleanEmail(value) {
    return value.replace(/[<>()\"',;:]+$/, "").trim();
  }

  function looksLikeDate(value) {
    return (
      /^\d{4}[ \t.\-]\d{1,2}[ \t.\-]\d{1,2}$/.test(value) ||
      /^\d{1,2}[ \t.\-]\d{1,2}[ \t.\-]\d{2,4}$/.test(value)
    );
  }

  function isBlockedBefore(text, index) {
    const before = text.slice(Math.max(0, index - 40), index);
    return BLOCKED_LABEL_RE.test(before);
  }

  function extractPhones(text) {
    const found = [];
    const seen = new Set();

    for (const match of text.matchAll(PHONE_CANDIDATE_RE)) {
      const raw = match[0].replace(/^[ \t]+|[ \t.\-()]+$/g, "");
      if (!raw || looksLikeDate(raw)) continue;

      const digits = raw.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) continue;

      const hasPlus = /^\+/.test(raw);
      const hasSeparator = /[ \t.\-()]/.test(raw);
      // Long unbroken numbers are usually account/reference numbers. Require
      // a country-code prefix or some formatting before accepting them.
      if (!hasPlus && !hasSeparator && digits.length > 10) continue;
      if (isBlockedBefore(text, match.index)) continue;

      if (seen.has(digits)) continue;
      seen.add(digits);
      found.push(raw);
    }

    return found;
  }

  function addEmail(target, value) {
    const email = cleanEmail(value);
    if (!email || email.length > 254) return;
    if (
      !target.emails.some((item) => item.toLowerCase() === email.toLowerCase())
    ) {
      target.emails.push(email);
    }
  }

  function addPhone(target, value) {
    const phone = value.trim();
    if (!phone) return;
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) return;
    if (target.phones.some((item) => item.replace(/\D/g, "") === digits))
      return;
    target.phones.push(phone);
  }

  function textOf(element) {
    return (element.innerText || element.textContent || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function toArray(value) {
    if (value === null || value === undefined || value === "") return [];
    return (Array.isArray(value) ? value : [value])
      .map((item) => String(item))
      .filter(Boolean);
  }

  function toNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function unique(values) {
    return [...new Set(values)];
  }

  function getCompany() {
    const ogTitle = document
      .querySelector('meta[property="og:site_name"]')
      ?.content?.trim();
    if (ogTitle && ogTitle.length <= 200) return ogTitle;

    const h1 = document
      .querySelector("h1")
      ?.innerText?.replace(/\s+/g, " ")
      .trim();
    if (h1 && h1.length <= 200) return h1;

    const title = document.title.replace(/\s+/g, " ").trim();
    return title || location.hostname;
  }

  function cleanService(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .replace(/^["'\|]+|["'|]+$/g, "")
      .trim()
      .slice(0, 120);
  }

  function serviceFromEntity(entity) {
    const keys = [
      "serviceType",
      "category",
      "additionalType",
      "applicationCategory",
    ];

    for (const key of keys) {
      for (const value of toArray(entity[key])) {
        const text = cleanService(value);
        if (!text || /^https?:\/\//i.test(text)) continue;
        if (
          /^(LocalBusiness|Organization|Restaurant|Cafe|CoffeeShop)$/i.test(
            text,
          )
        )
          continue;
        return text;
      }
    }

    return "";
  }

  function pageService() {
    const title = cleanService(
      (document.title || "").replace(
        /\s*[-|–—]\s*Google (Maps|Search)\s*$/i,
        "",
      ),
    );
    const candidates = [];

    if (title && !/^google (maps|search)$/i.test(title)) candidates.push(title);

    const h1 = document
      .querySelector("h1")
      ?.innerText?.replace(/\s+/g, " ")
      .trim();
    if (h1 && h1.length <= 160 && !/^google (maps|search)$/i.test(h1)) {
      candidates.push(h1);
    }

    const match = location.pathname.match(/\/(?:search|query)\/([^/?#]+)/i);
    if (match) {
      candidates.push(
        decodeURIComponent(match[1].replace(/\+/g, " ")).slice(0, 160),
      );
    }

    for (const candidate of candidates) {
      const text = cleanService(candidate);
      if (text && !/^google (maps|search)$/i.test(text)) return text;
    }

    return "General";
  }

  function serviceFromScope(scope) {
    const selectors = [
      "[itemprop='category']",
      "[data-service]",
      "[class*='service' i]",
      "[class*='category' i]",
    ];

    for (const selector of selectors) {
      for (const element of scope.querySelectorAll(selector)) {
        const style = window.getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") continue;

        const text = cleanService(textOf(element));
        if (!text || text.length > 120) continue;
        if (/^\d+(\.\d+)?\s*(out of 5|\/5|stars?)/i.test(text)) continue;
        if (/^(rating|reviews?|ratings?)$/i.test(text)) continue;

        return text;
      }
    }

    return "";
  }

  function fallbackService() {
    return /\/place\//i.test(location.pathname) ? "General" : pageService();
  }

  function extractService(scope) {
    return serviceFromScope(scope || document) || fallbackService();
  }

  function collectJsonLdEntities() {
    const entities = [];
    const seen = new Set();

    const visit = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach(visit);
        return;
      }
      if (value["@graph"]) {
        visit(value["@graph"]);
        return;
      }

      const type = []
        .concat(value["@type"] || [])
        .map(String)
        .join(" ");
      const hasContact = value.telephone || value.email || value.address;
      const looksBusiness =
        /business|organization|restaurant|store|shop|clinic|hotel|local|place|brand/i.test(
          type,
        ) ||
        (value.name && hasContact && value["@type"] !== "WebPage");

      if (!looksBusiness || !value.name) return;

      const key = [value.name, value.url || value["@id"] || value.telephone]
        .filter(Boolean)
        .join("|")
        .toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      entities.push(value);
    };

    for (const script of document.querySelectorAll(
      'script[type="application/ld+json"]',
    )) {
      try {
        visit(JSON.parse(script.textContent || ""));
      } catch (_) {
        // Ignore malformed or non-JSON-LD blocks.
      }
    }

    return entities;
  }

  function addressText(address) {
    if (!address) return "";
    if (typeof address === "string") return address.replace(/\s+/g, " ").trim();
    if (typeof address !== "object") return "";

    return [
      address.streetAddress,
      address.addressLocality,
      address.addressRegion,
      address.postalCode,
      address.addressCountry,
    ]
      .map((part) => (Array.isArray(part) ? part.join(", ") : part))
      .filter((part) => part && String(part).trim())
      .map((part) => String(part).trim())
      .join(", ");
  }

  function ratingFromEntity(entity) {
    const aggregate = entity.aggregateRating || entity.rating || {};
    return {
      rating: toNumber(aggregate.ratingValue ?? entity.ratingValue),
      reviews: toNumber(
        aggregate.reviewCount ?? aggregate.ratingCount ?? entity.reviewCount,
      ),
    };
  }

  function pageLocation() {
    const meta = (selector) =>
      document.querySelector(selector)?.content?.trim();

    const composed = [
      meta('meta[itemprop="streetAddress"]'),
      meta('meta[itemprop="addressLocality"]'),
      meta('meta[itemprop="addressRegion"]'),
      meta('meta[itemprop="postalCode"]'),
      meta('meta[itemprop="addressCountry"]'),
    ]
      .filter(Boolean)
      .join(", ");

    if (composed) return composed.slice(0, 300);

    const addressElement = document.querySelector(
      "address, [itemprop='streetAddress']",
    );
    if (addressElement) {
      const text = textOf(addressElement);
      if (text) return text.slice(0, 300);
    }

    return "";
  }

  function pageRating() {
    const entity = collectJsonLdEntities()[0];
    if (entity) return ratingFromEntity(entity);

    return {
      rating: toNumber(
        document.querySelector('meta[itemprop="ratingValue"]')?.content ||
          document
            .querySelector("[itemprop='ratingValue']")
            ?.getAttribute("content"),
      ),
      reviews: toNumber(
        document.querySelector('meta[itemprop="ratingCount"]')?.content ||
          document.querySelector('meta[itemprop="reviewCount"]')?.content,
      ),
    };
  }

  function firstHeading(card) {
    const selectors = [
      "h2",
      "h3",
      "h4",
      "h1",
      "[itemprop='name']",
      "[class*='name' i]",
    ];

    for (const selector of selectors) {
      for (const element of card.querySelectorAll(selector)) {
        const text = textOf(element);
        if (text && text.length <= 200) return text;
      }
    }

    return "";
  }

  function hasContactInfo(text) {
    return (
      text.includes("@") ||
      /(?<!\d)(?:\+?\d[\d\s.\-()]{6,}\d)(?!\d)/.test(text) ||
      /\b(address|street|road|lane|avenue|way|plot|house|sector|city|district)\b/i.test(
        text,
      )
    );
  }

  function findCardForRating(anchor) {
    let node = anchor;

    for (
      let depth = 0;
      node && node !== document.body && depth < 6;
      depth += 1
    ) {
      const text = textOf(node);
      if (text.length > 3000) break;
      if (firstHeading(node) && hasContactInfo(text)) return node;
      node = node.parentElement;
    }

    return anchor.parentElement || anchor;
  }

  function parseRating(card, anchor) {
    const parts = [];
    if (anchor) {
      parts.push(anchor.getAttribute("aria-label") || anchor.textContent || "");
    }

    for (const element of card.querySelectorAll(
      "[aria-label*='star' i], [class*='rating' i], [itemprop='ratingValue']",
    )) {
      parts.push(
        element.getAttribute("aria-label") || element.textContent || "",
      );
      if (element.getAttribute("itemprop") === "ratingValue") {
        parts.push(element.getAttribute("content") || "");
      }
    }

    const text = parts.join(" ") + " " + textOf(card);
    let rating = null;
    const ratingMatch = text.match(
      /(\d+(?:[.,]\d+)?)\s*(?:out\s+of\s+(?:5|\d+)\s*(?:stars?)?|\/5|stars?)/i,
    );
    if (ratingMatch) rating = Number(ratingMatch[1].replace(",", "."));

    if (rating === null) {
      const meta = card.querySelector("[itemprop='ratingValue']");
      if (meta) {
        const content = meta.getAttribute("content") || meta.textContent;
        rating = toNumber(content);
      }
    }

    const reviewMatch = text.match(/(\d[\d,]*)\s*(?:reviews?|ratings?)/i);
    const reviews = reviewMatch
      ? toNumber(reviewMatch[1].replace(/,/g, ""))
      : null;

    return { rating, reviews };
  }

  function extractLocation(card) {
    const direct = card.querySelector(
      "address, [itemprop='streetAddress'], [itemprop='addressLocality'], [class*='address' i]",
    );
    if (direct) {
      const text = textOf(direct);
      if (text && text.length <= 300) return text;
    }

    const lines = (card.innerText || "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 8 && line.length < 200);

    const addressLine = lines.find(
      (line) =>
        /\b\d+\b/.test(line) &&
        /\b(street|st|road|lane|avenue|way|plot|house|sector|town|city|district)\b/i.test(
          line,
        ),
    );

    return addressLine || "";
  }

  const VISIBILITY_RE =
    /\b(sponsored|featured|promoted|advertisement|\bads?\b|claimed|unclaimed|verified|premium)\b/i;

  function detectVisibility(root) {
    const text = textOf(root);
    const textMatch = text.match(VISIBILITY_RE);
    if (textMatch) {
      return textMatch[1].charAt(0).toUpperCase() + textMatch[1].slice(1);
    }

    const className = typeof root.className === "string" ? root.className : "";
    const classMatch = className.match(VISIBILITY_RE);
    if (classMatch) {
      return classMatch[1].charAt(0).toUpperCase() + classMatch[1].slice(1);
    }

    return "Normal";
  }

  function pageUrl(card) {
    const anchor = card.querySelector("a[href]");
    if (!anchor) return location.href;

    const href = (anchor.getAttribute("href") || "").trim();
    if (/^(#|javascript:|mailto:|tel:)/i.test(href)) return location.href;

    try {
      return new URL(href, location.href).href;
    } catch (_) {
      return location.href;
    }
  }

  function extractCardListings() {
    const anchors = [
      ...document.querySelectorAll(
        "[aria-label*='star' i], [class*='rating' i], [itemprop='ratingValue']",
      ),
    ];

    const rows = [];
    const seen = new Set();

    for (const anchor of anchors) {
      const card = findCardForRating(anchor);
      if (!card) continue;

      const name = firstHeading(card);
      if (!name) continue;

      const text = textOf(card);
      if (text.length > 5000) continue;

      const emails = unique(
        Array.from(text.matchAll(EMAIL_RE))
          .map((match) => cleanEmail(match[0]))
          .filter(Boolean),
      );
      const phones = unique(extractPhones(text));
      const key = `${name.toLowerCase()}|${phones[0] || ""}|${emails[0] || ""}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const rating = parseRating(card, anchor);
      rows.push({
        rank: rows.length + 1,
        name: name.slice(0, 200),
        emails,
        phones,
        location: extractLocation(card).slice(0, 300),
        rating: rating.rating,
        reviews: rating.reviews,
        visibility: detectVisibility(card),
        url: pageUrl(card),
        service: extractService(card),
      });

      if (rows.length >= MAX_LISTINGS) break;
    }

    return rows;
  }

  function extractJsonLdListings() {
    return collectJsonLdEntities()
      .slice(0, MAX_LISTINGS)
      .map((entity, index) => {
        const rating = ratingFromEntity(entity);

        return {
          rank: index + 1,
          name: String(entity.name || getCompany() || "").slice(0, 200),
          emails: unique(
            toArray(entity.email)
              .map((email) => cleanEmail(email))
              .filter(Boolean),
          ),
          phones: unique(extractPhones(toArray(entity.telephone).join(" "))),
          location: addressText(entity.address).slice(0, 300),
          rating: rating.rating,
          reviews: rating.reviews,
          visibility: "Normal",
          url: String(entity.url || location.href).slice(0, 2000),
          service: serviceFromEntity(entity) || fallbackService(),
        };
      });
  }

  function extractPageRow(contacts) {
    const rating = pageRating();

    return {
      rank: 1,
      name: contacts.company || "",
      emails: contacts.emails,
      phones: contacts.phones,
      location: pageLocation(),
      rating: rating.rating,
      reviews: rating.reviews,
      visibility: "Unknown",
      url: contacts.url,
      service: fallbackService(),
    };
  }

  function extractData() {
    if (!document.body) {
      return {
        company: "",
        emails: [],
        phones: [],
        url: location.href,
        listings: [],
      };
    }

    const result = {
      company: getCompany(),
      emails: [],
      phones: [],
      url: location.href,
      listings: [],
    };

    const text = document.body.innerText || "";

    for (const match of text.matchAll(EMAIL_RE)) {
      addEmail(result, match[0]);
    }

    for (const phone of extractPhones(text)) {
      addPhone(result, phone);
    }

    // mailto:/tel: links are often more reliable than text on the page.
    for (const link of document.querySelectorAll("a[href]")) {
      const href = (link.getAttribute("href") || "").trim();
      const lower = href.toLowerCase();

      if (lower.startsWith("mailto:")) {
        addEmail(result, href.slice(7).split(/[?#]/)[0]);
      } else if (lower.startsWith("tel:")) {
        addPhone(result, href.slice(4).replace(/[?#].*$/, ""));
      }
    }

    const cardListings = extractCardListings();
    const jsonLdListings = extractJsonLdListings();
    let listings = jsonLdListings;

    if (cardListings.length >= 2) listings = cardListings;
    else if (!listings.length && cardListings.length === 1)
      listings = cardListings;

    result.listings = listings.length ? listings : [extractPageRow(result)];

    return result;
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request && request.action === "PING") {
      sendResponse({ ok: true });
      return;
    }

    if (request && request.action === "SCRAPE_DATA") {
      try {
        sendResponse(extractData());
      } catch (error) {
        sendResponse({
          error: (error && error.message) || "Could not read this page.",
        });
      }
    }
  });
})();
