const assert = require("assert");
const LeadCore = require("../lead-core.js");
const { createLeadEngine } = require("../lead-engine.js");

async function main() {
  const cafeListing = {
  name: "Cafe Test",
  emails: ["a@example.com"],
  phones: ["+92 300 1112233"],
  location: "123 Main St, Lahore",
  service: "Petrol Delivery Service",
  rating: 4.5,
  reviews: 128,
  visibility: "Featured",
  url: "https://example.com/cafe",
};

const duplicateListing = {
  name: "Cafe Test",
  emails: ["b@example.com"],
  phones: ["+92 300 1112233"],
  location: "123 Main St, Lahore",
  service: "Coffee",
  visibility: "Normal",
  url: "https://example.com/cafe",
};

const cafeLead = LeadCore.leadFromListing(cafeListing, "https://example.com/cafe");
assert.strictEqual(cafeLead.name, "Cafe Test");
assert.deepStrictEqual(cafeLead.emails, ["a@example.com"]);
assert.strictEqual(cafeLead.rating, 4.5);
assert.strictEqual(cafeLead.reviews, 128);
assert.strictEqual(cafeLead.visibility, "Featured");
assert.strictEqual(cafeLead.source, "website");
assert.ok(LeadCore.leadKeys(cafeLead).has("phone:923001112233"));

const merged = LeadCore.dedupeLeads([
  cafeLead,
  LeadCore.leadFromListing(duplicateListing, "https://example.com/cafe"),
]);
assert.strictEqual(merged.length, 1);
assert.deepStrictEqual(merged[0].emails, ["a@example.com", "b@example.com"]);
assert.strictEqual(merged[0].source, "website");
assert.ok(merged[0].categories.includes("Petrol Delivery Service"));
assert.ok(merged[0].categories.includes("Coffee"));

const placeLead = LeadCore.leadFromPlace({
  id: "places/ChIJTEST",
  displayName: { text: "Hotel X" },
  nationalPhoneNumber: "+92 321 0000000",
  websiteUri: "https://hotel.example.com",
  formattedAddress: "45 Road, Lahore",
  rating: 4.2,
  userRatingCount: 30,
  types: ["lodging", "point_of_interest"],
  googleMapsUri: "https://maps.google.com/?q=place_id:X",
});
assert.strictEqual(placeLead.name, "Hotel X");
assert.strictEqual(placeLead.placeId, "ChIJTEST");
assert.strictEqual(placeLead.source, "maps");
assert.strictEqual(placeLead.websites[0], "https://hotel.example.com");
assert.deepStrictEqual(LeadCore.leadRow(placeLead).slice(0, 8), [
  "Hotel X",
  "",
  "+92 321 0000000",
  "45 Road, Lahore",
  "https://hotel.example.com",
  "lodging; point_of_interest",
  4.2,
  30,
]);

const saved = { leads: [] };
const engine = createLeadEngine({
  loadLeads: async () => saved.leads,
  saveLeads: async (leads) => {
    saved.leads = leads;
  },
  scrapeUrl: async (url) => {
    if (url.includes("a.example")) return { listings: [cafeListing] };
    if (url.includes("b.example")) return { listings: [duplicateListing] };
    throw new Error(`unexpected website: ${url}`);
  },
  placesSearch: async (query) => {
    if (query !== "cafe") return [];
    return [
      {
        id: "places/ChIJTEST",
        displayName: { text: "Cafe Test" },
        nationalPhoneNumber: "+92 300 1112233",
        websiteUri: "https://cafe.example.com",
        formattedAddress: "123 Main St, Lahore",
        rating: 4.5,
        userRatingCount: 128,
        types: ["cafe"],
        googleMapsUri: "https://maps.google.com/?q=place_id:X",
      },
      {
        id: "places/ChIJHOTEL",
        displayName: { text: "Hotel X" },
        nationalPhoneNumber: "+92 321 0000000",
        websiteUri: "https://hotel.example.com",
        formattedAddress: "45 Road, Lahore",
        rating: 4.2,
        userRatingCount: 30,
        types: ["lodging"],
        googleMapsUri: "https://maps.google.com/?q=place_id:Y",
      },
    ];
  },
});

const progress = [];
const result = await engine.runLeads(
  {
    websites: ["https://a.example", "https://b.example"],
    maps: ["cafe"],
    placesApiKey: "test-key",
    scrapeMapWebsites: false,
    dedupe: true,
    limit: 100,
  },
  (event) => progress.push(event),
);

assert.strictEqual(result.count, 2);
assert.strictEqual(result.leads.length, 2);
assert.strictEqual(saved.leads.length, 2);
assert.ok(result.errors.length === 0, JSON.stringify(result.errors));
assert.ok(progress.some((event) => event.phase === "done"));
assert.ok(result.leads.some((lead) => lead.name === "Cafe Test" && lead.emails.includes("b@example.com")));
assert.ok(result.leads.some((lead) => lead.name === "Hotel X" && lead.placeId === "ChIJHOTEL"));

const noKey = createLeadEngine({
  loadLeads: async () => [],
  saveLeads: async () => {},
  scrapeUrl: async () => ({ listings: [] }),
  placesSearch: async () => {
    throw new Error("should not be called");
  },
});
const noKeyResult = await noKey.runLeads({ maps: ["coffee"], placesApiKey: "" }, () => {});
assert.strictEqual(noKeyResult.count, 0);
assert.ok(noKeyResult.errors.some((error) => /Places API key/.test(error.message)));

const limited = createLeadEngine({
  loadLeads: async () => [],
  saveLeads: async () => {},
  scrapeUrl: async (url) => ({
    listings: [{ name: `Cafe ${url}`, phones: [`+92 300 ${Math.random().toString().slice(2, 11)}`] }],
  }),
  placesSearch: async () => [],
});
const limitResult = await limited.runLeads(
  { websites: ["https://one.example", "https://two.example", "https://three.example"], limit: 2 },
  () => {},
);
assert.ok(limitResult.errors.some((error) => /limit/i.test(error.message)));

console.log("lead-core/lead-engine: 5 assertions groups passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});