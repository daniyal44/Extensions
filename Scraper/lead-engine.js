(function (global, factory) {
  if (typeof module === "object" && module.exports)
    module.exports = factory(require("./lead-core.js"));
  else global.LeadEngine = factory(global.LeadCore);
})(typeof globalThis !== "undefined" ? globalThis : this, function (LeadCore) {
  "use strict";

  const MAX_STORED = 2000;

  function createLeadEngine(deps) {
    async function addLead(leads, lead) {
      const keys = LeadCore.leadKeys(lead);
      for (const existing of leads) {
        const existingKeys = LeadCore.leadKeys(existing);
        if ([...keys].some((key) => existingKeys.has(key))) {
          LeadCore.mergeLeads(existing, lead);
          return;
        }
      }
      leads.push(lead);
    }

    async function runLeads(payload, onProgress) {
      const websites = (payload.websites || [])
        .map(String)
        .map((value) => value.trim())
        .filter(Boolean);
      const maps = (payload.maps || [])
        .map(String)
        .map((value) => value.trim())
        .filter(Boolean);
      const apiKey = payload.placesApiKey || "";
      const scrapeMapWebsites = payload.scrapeMapWebsites !== false;
      const dedupe = payload.dedupe !== false;
      const limit = Math.max(1, Number(payload.limit) || 500);

      const existing = (await deps.loadLeads()) || [];
      const leads = [];
      const errors = [];
      let done = 0;
      const total = Math.max(1, websites.length + maps.length);

      const emit = (phase) => {
        if (typeof onProgress === "function") {
          onProgress({ done, total, totalLeads: leads.length, phase });
        }
      };

      for (const url of websites) {
        if (leads.length >= limit) {
          errors.push({
            source: url,
            message: `Lead limit (${limit}) reached; remaining URLs skipped.`,
          });
          break;
        }

        try {
          const result = await deps.scrapeUrl(url);
          const listings = Array.isArray(result && result.listings)
            ? result.listings
            : [];
          for (const listing of listings)
            addLead(leads, LeadCore.leadFromListing(listing, url));
        } catch (error) {
          errors.push({
            source: url,
            message: (error && error.message) || String(error),
          });
        }

        done += 1;
        emit("websites");
      }

      for (const query of maps) {
        if (leads.length >= limit) {
          errors.push({
            source: query,
            message: `Lead limit (${limit}) reached; remaining searches skipped.`,
          });
          break;
        }

        try {
          if (apiKey) {
            const places = await deps.placesSearch(query, apiKey, 20);
            for (const place of places || []) {
              if (leads.length >= limit) break;

              let lead = LeadCore.leadFromPlace(place);
              const website = lead.websites && lead.websites[0];

              if (scrapeMapWebsites && website) {
                try {
                  const site = await deps.scrapeUrl(website);
                  for (const listing of (site && site.listings) || []) {
                    lead.emails = LeadCore.unique([
                      ...(lead.emails || []),
                      ...((listing && listing.emails) || []),
                    ]);
                    lead.phones = LeadCore.unique([
                      ...(lead.phones || []),
                      ...((listing && listing.phones) || []),
                    ]);
                    if (listing && listing.location) {
                      lead.addresses = LeadCore.unique([
                        ...(lead.addresses || []),
                        listing.location,
                      ]);
                    }
                  }
                } catch (_) {
                  // The place record remains usable even if its website cannot be scraped.
                }
              }

              addLead(leads, lead);
            }
          } else if (/^https?:\/\//i.test(query)) {
            const result = await deps.scrapeUrl(query);
            for (const listing of (result && result.listings) || []) {
              addLead(leads, LeadCore.leadFromListing(listing, query));
            }
          } else {
            errors.push({
              source: query,
              message:
                "Maps search needs a Google Places API key. Add a key, or paste a Maps place URL instead.",
            });
          }
        } catch (error) {
          errors.push({
            source: query,
            message: (error && error.message) || String(error),
          });
        }

        done += 1;
        emit("maps");
      }

      const merged = dedupe ? LeadCore.dedupeLeads(leads) : leads;
      const all = (
        dedupe
          ? LeadCore.dedupeLeads([...(existing || []), ...merged])
          : [...(existing || []), ...merged]
      ).slice(0, MAX_STORED);

      await deps.saveLeads(all);
      emit("done");

      return {
        leads: all,
        runLeads: merged,
        added: Math.max(0, all.length - (existing || []).length),
        errors,
        count: all.length,
      };
    }

    return { runLeads };
  }

  return { createLeadEngine, MAX_STORED };
});
