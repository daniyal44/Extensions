const statusElement = document.getElementById("status");
const resultsSection = document.getElementById("results");
const listingsElement = document.getElementById("listings");
const companyElement = document.getElementById("company");
const countElement = document.getElementById("count");
const pageLink = document.getElementById("pageLink");
const emptyState = document.getElementById("empty");
const emptyText = document.getElementById("emptyText");
const preview = document.getElementById("preview");
const scrapeButton = document.getElementById("scrape");
const exportButton = document.getElementById("export");
const batchLeadsButton = document.getElementById("batchLeads");
const formatSelect = document.getElementById("format");
const versionElement = document.getElementById("version");
const tableView = document.getElementById("tableView");
const viewTable = document.getElementById("viewTable");
const viewCards = document.getElementById("viewCards");

const MAX_LISTINGS = 100;
const CSV_COLUMNS = [
  "Business Name",
  "Email",
  "Contact Number",
  "Reviews",
  "Service",
  "Top Rank",
  "Location",
  "Visibility",
  "URL",
];

let currentRows = [];
let busy = false;
let currentTabId = null;

function setStatus(message, state = "info") {
  statusElement.textContent = message;
  statusElement.dataset.state = state;
}

function setBusy(value) {
  busy = value;
  scrapeButton.disabled = value;
  exportButton.disabled = value || currentRows.length === 0;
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

function shortUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return `${url.hostname}${url.pathname}`;
  } catch (_) {
    return value;
  }
}

function normalizeRows(data) {
  const source =
    Array.isArray(data.listings) && data.listings.length
      ? data.listings
      : [
          {
            rank: 1,
            name: data.company || "",
            service: "General",
            emails: data.emails || [],
            phones: data.phones || [],
            location: "",
            rating: null,
            reviews: null,
            visibility: "",
            url: data.url || "",
          },
        ];

  return source.slice(0, MAX_LISTINGS).map((row, index) => ({
    rank: Number.isFinite(Number(row.rank)) ? Number(row.rank) : index + 1,
    name: String(row.name || data.company || "").slice(0, 200),
    service: String(row.service || "General").slice(0, 120) || "General",
    emails: toArray(row.emails).slice(0, 50),
    phones: toArray(row.phones).slice(0, 50),
    location: String(row.location || "").slice(0, 300),
    rating: toNumber(row.rating),
    reviews: toNumber(row.reviews),
    visibility: String(row.visibility || "Unknown").slice(0, 60) || "Unknown",
    url: String(row.url || data.url || "").slice(0, 2000),
  }));
}

function renderListings(rows) {
  listingsElement.textContent = "";

  for (const row of rows) {
    const article = document.createElement("article");
    article.className = "listing";
    article.dataset.visibility = row.visibility;

    const head = document.createElement("div");
    head.className = "listing-head";

    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = `#${row.rank}`;

    const name = document.createElement("h3");
    name.textContent = row.name || "Unknown business";

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = row.visibility;

    head.append(rank, name, badge);

    const meta = document.createElement("div");
    meta.className = "meta";

    if (row.rating !== null) {
      const rating = document.createElement("span");
      rating.className = "rating";
      rating.textContent =
        `★ ${row.rating.toFixed(1)}` +
        (row.reviews !== null ? ` (${row.reviews})` : "");
      meta.append(rating);
    }

    if (row.location) {
      const location = document.createElement("span");
      location.className = "location";
      location.textContent = row.location;
      meta.append(location);
    }

    const service = document.createElement("span");
    service.className = "service";
    service.textContent = row.service;
    meta.append(service);

    if (row.rating === null && !row.location) {
      const unknown = document.createElement("span");
      unknown.className = "empty-field";
      unknown.textContent = "No rating/location on page";
      meta.append(unknown);
    }

    const contacts = document.createElement("div");
    contacts.className = "contacts";

    for (const email of row.emails) {
      const link = document.createElement("a");
      link.href = `mailto:${email}`;
      link.textContent = email;
      contacts.append(link);
    }

    for (const phone of row.phones) {
      const link = document.createElement("a");
      link.href = `tel:${phone.replace(/[^\d+]/g, "")}`;
      link.textContent = phone;
      contacts.append(link);
    }

    if (!row.emails.length && !row.phones.length) {
      const empty = document.createElement("span");
      empty.className = "empty-field";
      empty.textContent = "No email/phone found";
      contacts.append(empty);
    }

    article.append(head, meta, contacts);
    listingsElement.append(article);
  }
}

function csvValue(value) {
  const string = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(string) ? `"${string.replace(/"/g, '""')}"` : string;
}

function formatReviews(rating, reviews) {
  if (rating === null && reviews === null) return "";
  if (rating === null) return String(reviews);
  if (reviews === null) return rating.toFixed(1);
  return `${rating.toFixed(1)} (${reviews})`;
}

function rowValues(row) {
  return [
    row.name,
    row.emails.join("; "),
    row.phones.join("; "),
    formatReviews(row.rating, row.reviews),
    row.service,
    row.rank,
    row.location,
    row.visibility,
    row.url,
  ];
}

function buildCsv(rows) {
  const lines = [CSV_COLUMNS.join(",")];

  for (const row of rows) {
    lines.push(rowValues(row).map(csvValue).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function fileNameFor(rows, extension = "csv") {
  const row = rows[0] || {};
  let host = "contacts";

  if (row.url) {
    try {
      host = new URL(row.url).hostname;
    } catch (_) {
      // Keep the fallback.
    }
  }

  const base = String(row.name || host)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const stamp = new Date().toISOString().slice(0, 10);

  return `${base || "contacts"}-${stamp}.${extension}`;
}

function showView(view) {
  const isTable = view === "table";
  tableView.hidden = !isTable;
  listingsElement.hidden = isTable;
  viewTable.classList.toggle("active", isTable);
  viewCards.classList.toggle("active", !isTable);
}

function appendContacts(cell, values, type) {
  if (!values.length) {
    cell.textContent = "—";
    return;
  }

  const fragment = document.createDocumentFragment();
  values.forEach((value, index) => {
    if (index) fragment.append(document.createTextNode(" "));
    const link = document.createElement("a");
    link.href =
      type === "email"
        ? `mailto:${value}`
        : `tel:${value.replace(/[^\d+]/g, "")}`;
    link.textContent = value;
    fragment.append(link);
  });
  cell.append(fragment);
}

function renderTable(rows) {
  tableView.textContent = "";

  const wrap = document.createElement("div");
  wrap.className = "table-wrap";

  const table = document.createElement("table");
  table.className = "data-table";

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const label of [
    "#",
    "Business Name",
    "Email",
    "Contact Number",
    "Reviews",
    "Service",
    "Location",
    "Visibility",
    "URL",
  ]) {
    const th = document.createElement("th");
    th.textContent = label;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement("tbody");
  for (const row of rows) {
    const tr = document.createElement("tr");

    const rank = document.createElement("td");
    rank.className = "num";
    rank.textContent = `#${row.rank}`;

    const name = document.createElement("td");
    name.textContent = row.name || "—";

    const email = document.createElement("td");
    appendContacts(email, row.emails, "email");

    const phone = document.createElement("td");
    appendContacts(phone, row.phones, "phone");

    const reviews = document.createElement("td");
    reviews.className = "reviews";
    reviews.textContent = formatReviews(row.rating, row.reviews) || "—";

    const service = document.createElement("td");
    service.textContent = row.service || "—";

    const location = document.createElement("td");
    location.textContent = row.location || "—";

    const visibility = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = row.visibility;
    visibility.append(badge);

    const url = document.createElement("td");
    if (row.url) {
      const link = document.createElement("a");
      link.href = row.url;
      link.textContent = shortUrl(row.url) || row.url;
      link.target = "_blank";
      link.rel = "noreferrer";
      url.append(link);
    } else {
      url.textContent = "—";
    }

    tr.append(
      rank,
      name,
      email,
      phone,
      reviews,
      service,
      location,
      visibility,
      url,
    );
    tbody.append(tr);
  }

  table.append(tbody);
  wrap.append(table);
  tableView.append(wrap);
}

function renderResults(rows, data) {
  currentRows = rows;
  renderListings(rows);
  renderTable(rows);
  showView("table");

  companyElement.textContent = data.company || rows[0]?.name || "Results";
  countElement.textContent = `${rows.length} ${
    rows.length === 1 ? "listing" : "listings"
  }`;

  const url = rows[0]?.url || data.url || "#";
  pageLink.href = url;
  pageLink.textContent = shortUrl(url) || "No link";

  preview.textContent = buildCsv(rows);
  exportButton.disabled = false;

  const emailTotal = rows.reduce((total, row) => total + row.emails.length, 0);
  const phoneTotal = rows.reduce((total, row) => total + row.phones.length, 0);

  if (rows.length === 1) {
    setStatus(
      `Found ${emailTotal} email${emailTotal === 1 ? "" : "s"} and ${phoneTotal} phone${
        phoneTotal === 1 ? "" : "s"
      } on this page.`,
      "success",
    );
  } else {
    setStatus(
      `Found ${rows.length} listings — ${emailTotal} emails · ${phoneTotal} phones.`,
      "success",
    );
  }
}

function renderEmpty(message) {
  currentRows = [];
  resultsSection.hidden = true;
  emptyState.hidden = false;
  emptyText.textContent = message;
  setStatus(message);
  exportButton.disabled = true;
}

async function init() {
  versionElement.textContent = `v${chrome.runtime.getManifest().version}`;

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    currentTabId = tab?.id || null;
    const tabUrl = tab?.url || "";

    if (!/^https?:\/\//i.test(tabUrl)) {
      companyElement.textContent = "No page loaded";
      countElement.textContent = "0 listings";
      pageLink.href = "#";
      pageLink.textContent = "";
      scrapeButton.disabled = true;
      setStatus("Open a normal web page to scrape its contacts.", "error");
      return;
    }

    let displayUrl = tabUrl;
    let hostname = "";
    try {
      const url = new URL(tabUrl);
      hostname = url.hostname;
      displayUrl = `${hostname}${url.pathname}`;
    } catch (_) {
      // Keep the full URL if it cannot be parsed.
    }

    if (displayUrl.length > 70) displayUrl = `${displayUrl.slice(0, 67)}...`;

    companyElement.textContent = "Contact Scraper";
    countElement.textContent = "0 listings";
    pageLink.href = tabUrl;
    pageLink.textContent = displayUrl;
    document.getElementById("pageTitle").textContent = displayUrl;
    document.getElementById("pageHost").textContent = hostname;
    scrapeButton.disabled = false;
    setStatus(
      "Press Scrape page to extract contacts and listing details.",
      "info",
    );
  } catch (error) {
    console.error("Error getting current tab:", error);
    companyElement.textContent = "Error loading page";
    countElement.textContent = "0 listings";
    scrapeButton.disabled = true;
    setStatus("Could not read the current tab.", "error");
  }
}

async function scrape() {
  if (busy || !currentTabId) return;

  setBusy(true);
  setStatus("Reading this page…");

  try {
    let response;

    try {
      response = await chrome.tabs.sendMessage(currentTabId, {
        action: "SCRAPE_DATA",
      });
    } catch (error) {
      // The content script may be missing when the tab was opened before the
      // extension was loaded/reloaded. Attach it, then retry once.
      setStatus("Attaching to this page…");

      let attached = false;
      try {
        await chrome.tabs.sendMessage(currentTabId, { action: "PING" });
        attached = true;
      } catch (_) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: currentTabId },
            files: ["content.js"],
          });
          attached = true;
        } catch (_) {
          attached = false;
        }
      }

      if (!attached) {
        throw new Error(`Could not attach to this page (${error.message})`);
      }

      response = await chrome.tabs.sendMessage(currentTabId, {
        action: "SCRAPE_DATA",
      });
    }

    if (response?.error) throw new Error(response.error);

    const rows = normalizeRows(response);
    if (!rows.length) {
      renderEmpty("No contact details found on this page.");
      return;
    }

    resultsSection.hidden = false;
    emptyState.hidden = true;
    renderResults(rows, response);
  } catch (error) {
    renderEmpty(
      `Could not read this page: ${
        (error && error.message) || "unknown error"
      }. Reload the page and try again.`,
    );
  } finally {
    setBusy(false);
  }
}

function sheetRow(row) {
  return rowValues(row);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const vendorReady = new Map();

function loadVendor(file) {
  if (vendorReady.has(file)) return vendorReady.get(file);

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = chrome.runtime.getURL(`vendor/${file}`);
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Could not load ${file}`));
    document.head.append(script);
  });

  vendorReady.set(file, promise);
  return promise;
}

function exportCsv() {
  downloadBlob(
    new Blob([buildCsv(currentRows)], { type: "text/csv;charset=utf-8" }),
    fileNameFor(currentRows, "csv"),
  );
}

async function exportXlsx() {
  await loadVendor("xlsx.full.min.js");

  const sheet = XLSX.utils.aoa_to_sheet([
    CSV_COLUMNS,
    ...currentRows.map(sheetRow),
  ]);
  sheet["!cols"] = [8, 24, 24, 32, 24, 32, 10, 10, 14, 40];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Listings");
  const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" });

  downloadBlob(new Blob([buffer]), fileNameFor(currentRows, "xlsx"));
}

async function exportDocx() {
  await loadVendor("docx.bundle.js");

  const {
    Document,
    Packer,
    Paragraph,
    Table,
    TableRow,
    TableCell,
    WidthType,
    PageOrientation,
  } = window.DocxLib;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { size: { orientation: PageOrientation.LANDSCAPE } },
        },
        children: [
          new Paragraph({
            text: "Contact Scraper — Listings",
            bold: true,
            size: 32,
          }),
          new Paragraph({ text: `Page: ${currentRows[0]?.url || "—"}` }),
          new Paragraph({ text: `Generated: ${new Date().toLocaleString()}` }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: CSV_COLUMNS.map(
                  (header) =>
                    new TableCell({
                      children: [new Paragraph({ text: header, bold: true })],
                    }),
                ),
              }),
              ...currentRows.map(
                (row) =>
                  new TableRow({
                    children: [
                      new TableCell({
                        children: [new Paragraph({ text: String(row.rank) })],
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: row.name })],
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: row.service })],
                      }),
                      new TableCell({
                        children: [
                          new Paragraph({ text: row.emails.join("; ") }),
                        ],
                      }),
                      new TableCell({
                        children: [
                          new Paragraph({ text: row.phones.join("; ") }),
                        ],
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: row.location })],
                      }),
                      new TableCell({
                        children: [
                          new Paragraph({
                            text: row.rating === null ? "" : String(row.rating),
                          }),
                        ],
                      }),
                      new TableCell({
                        children: [
                          new Paragraph({
                            text:
                              row.reviews === null ? "" : String(row.reviews),
                          }),
                        ],
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: row.visibility })],
                      }),
                      new TableCell({
                        children: [new Paragraph({ text: row.url })],
                      }),
                    ],
                  }),
              ),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, fileNameFor(currentRows, "docx"));
}

async function exportPdf() {
  await loadVendor("jspdf.umd.min.js");
  await loadVendor("jspdf.plugin.autotable.min.js");

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text("Contact Scraper — Listings", 24, 24);
  doc.setFontSize(8);
  doc.text(`Page: ${currentRows[0]?.url || "—"}`, 24, 36);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 24, 46);

  doc.autoTable({
    startY: 56,
    head: [CSV_COLUMNS],
    body: currentRows.map(sheetRow),
    theme: "grid",
    styles: { fontSize: 6, cellPadding: 2, overflow: "linebreak" },
    headStyles: { fillColor: [31, 56, 100], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [242, 246, 250] },
    didDrawPage: () => {
      doc.setFontSize(7);
      doc.text(
        `Page ${doc.internal.getNumberOfPages()}`,
        doc.internal.pageSize.getWidth() - 40,
        doc.internal.pageSize.getHeight() - 12,
      );
    },
  });

  const output = doc.output("blob");
  const blob =
    output instanceof Blob
      ? output
      : new Blob([output], { type: "application/pdf" });
  downloadBlob(blob, fileNameFor(currentRows, "pdf"));
}

exportButton.addEventListener("click", async () => {
  if (!currentRows.length || busy) return;

  busy = true;
  setBusy(true);

  const format = formatSelect.value;

  try {
    if (format === "xlsx") await exportXlsx();
    else if (format === "docx") await exportDocx();
    else if (format === "pdf") await exportPdf();
    else exportCsv();

    setStatus("Export downloaded.", "success");
  } catch (error) {
    setStatus(`Export failed: ${error.message}`, "error");
  } finally {
    busy = false;
    setBusy(false);
  }
});

viewTable.addEventListener("click", () => showView("table"));
viewCards.addEventListener("click", () => showView("cards"));

scrapeButton.addEventListener("click", scrape);
batchLeadsButton.addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("leads.html") });
});

init();
