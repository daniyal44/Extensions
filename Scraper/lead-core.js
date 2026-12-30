(function (global, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else global.LeadCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function cleanText(value, max) {
    const text = String(value === null || value === undefined ? "" : value)
      .replace(/\s+/g, " ")
      .trim();
    return max ? text.slice(0, max) : text;
  }

  function unique(values) {
    return [
      ...new Set(
        values.filter(
          (value) => value !== null && value !== undefined && value !== "",
        ),
      ),
    ];
  }

  function toNumberOrNull(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function normalizeEmail(value) {
    return String(value || "")
      .trim()
      .toLowerCase();
  }

  function normalizePhone(value) {
    return String(value || "").replace(/[^\d+]/g, "");
  }

  function phoneDigits(value) {
    return normalizePhone(value).replace(/^\+/, "");
  }

  function domain(value) {
    try {
      return new URL(value).hostname.replace(/^www\./i, "").toLowerCase();
    } catch (_) {
      return "";
    }
  }

  function newId() {
    if (
      globalThis.crypto &&
      typeof globalThis.crypto.randomUUID === "function"
    ) {
      return globalThis.crypto.randomUUID();
    }
    return `lead-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function combineSource(a, b) {
    const sources = new Set([a, b].filter(Boolean));
    if (sources.size > 1) return "both";
    return sources.values().next().value || "";
  }

  function leadKeys(lead) {
    const keys = new Set();
    if (lead.placeId) keys.add(`place:${lead.placeId}`);

    for (const phone of lead.phones || []) {
      const digits = phoneDigits(phone);
      if (digits.length >= 7) keys.add(`phone:${digits}`);
    }

    for (const email of lead.emails || []) {
      const normalized = normalizeEmail(email);
      if (normalized) keys.add(`email:${normalized}`);
    }

    const blockedDomains = new Set([
      "google.com",
      "maps.google.com",
      "googleapis.com",
      "gstatic.com",
      "googleusercontent.com",
    ]);

    for (const website of lead.websites || []) {
      const host = domain(website);
      if (host && !blockedDomains.has(host)) keys.add(`domain:${host}`);
    }

    const name = cleanText(lead.name, 120).toLowerCase();
    const address = cleanText((lead.addresses || [])[0], 200).toLowerCase();

    if (name && address) keys.add(`nameaddr:${name}|${address}`);
    else if (name) keys.add(`name:${name}`);

    return keys;
  }

  function mergeLeads(target, addition) {
    if (!target) return addition;

    target.name = target.name || addition.name || "";
    target.emails = unique([
      ...(target.emails || []),
      ...(addition.emails || []),
    ]);
    target.phones = unique([
      ...(target.phones || []),
      ...(addition.phones || []),
    ]);
    target.addresses = unique([
      ...(target.addresses || []),
      ...(addition.addresses || []),
    ]);
    target.websites = unique([
      ...(target.websites || []),
      ...(addition.websites || []),
    ]);
    target.categories = unique([
      ...(target.categories || []),
      ...(addition.categories || []),
    ]);

    target.rating = target.rating ?? addition.rating ?? null;
    target.reviews = target.reviews ?? addition.reviews ?? null;
    target.visibility = target.visibility || addition.visibility || "Unknown";
    target.source = combineSource(target.source, addition.source);
    target.sourceUrl = target.sourceUrl || addition.sourceUrl || "";
    target.placeId = target.placeId || addition.placeId || "";

    const notes = [];
    if (target.notes) notes.push(target.notes);
    if (addition.notes) notes.push(addition.notes);
    target.notes = unique(notes).join("\n");

    target.updatedAt = new Date().toISOString();
    return target;
  }

  function dedupeLeads(leads) {
    const groups = [];

    for (const lead of leads) {
      const keys = leadKeys(lead);
      let group = null;

      for (const candidate of groups) {
        const candidateKeys = leadKeys(candidate);
        if ([...keys].some((key) => candidateKeys.has(key))) {
          group = candidate;
          break;
        }
      }

      if (group) mergeLeads(group, lead);
      else groups.push(lead);
    }

    return groups;
  }

  function leadFromListing(listing, sourceUrl) {
    return {
      id: newId(),
      name: cleanText(listing.name, 200),
      emails: unique(
        (listing.emails || []).map((email) => cleanText(email, 254)),
      ),
      phones: unique(
        (listing.phones || []).map((phone) => cleanText(phone, 60)),
      ),
      addresses: listing.location ? [cleanText(listing.location, 300)] : [],
      websites: [],
      categories: listing.service ? [cleanText(listing.service, 120)] : [],
      rating: toNumberOrNull(listing.rating),
      reviews: toNumberOrNull(listing.reviews),
      visibility: cleanText(listing.visibility || "Unknown", 60) || "Unknown",
      source: "website",
      sourceUrl: sourceUrl || "",
      placeId: "",
      notes: "",
      createdAt: new Date().toISOString(),
    };
  }

  function leadFromPlace(place) {
    const placeId = String(place.id || "").replace(/^places\//, "");
    const name =
      place.displayName && place.displayName.text
        ? place.displayName.text
        : place.name || "";
    const phone = place.nationalPhoneNumber || place.formattedPhoneNumber || "";
    const website = place.websiteUri || "";
    const address =
      place.formattedAddress ||
      (place.formattedAddress && place.formattedAddress.text) ||
      "";
    const mapsUrl =
      place.googleMapsUri ||
      (placeId
        ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
        : "");

    return {
      id: newId(),
      name: cleanText(name, 200),
      emails: [],
      phones: phone ? [cleanText(phone, 60)] : [],
      addresses: address ? [cleanText(address, 300)] : [],
      websites: website ? [cleanText(website, 500)] : [],
      categories: (place.types || [])
        .slice(0, 5)
        .map((type) => cleanText(type, 120))
        .filter(Boolean),
      rating: toNumberOrNull(place.rating),
      reviews: toNumberOrNull(place.userRatingCount),
      visibility: "Normal",
      source: "maps",
      sourceUrl: mapsUrl,
      placeId,
      notes: "",
      createdAt: new Date().toISOString(),
    };
  }

  const LEAD_COLUMNS = [
    "Business Name",
    "Email",
    "Phone",
    "Address",
    "Website",
    "Category/Service",
    "Rating",
    "Reviews",
    "Visibility",
    "Source",
    "Place ID",
    "Source URL",
    "Notes",
  ];

  function leadRow(lead) {
    return [
      lead.name || "",
      (lead.emails || []).join("; "),
      (lead.phones || []).join("; "),
      (lead.addresses || []).join("; "),
      (lead.websites || []).join("; "),
      (lead.categories || []).join("; "),
      lead.rating === null || lead.rating === undefined ? "" : lead.rating,
      lead.reviews === null || lead.reviews === undefined ? "" : lead.reviews,
      lead.visibility || "Unknown",
      lead.source || "",
      lead.placeId || "",
      lead.sourceUrl || "",
      lead.notes || "",
    ];
  }

  return {
    LEAD_COLUMNS,
    cleanText,
    unique,
    normalizeEmail,
    normalizePhone,
    phoneDigits,
    domain,
    leadKeys,
    mergeLeads,
    dedupeLeads,
    leadFromListing,
    leadFromPlace,
    leadRow,
  };
});
