(function () {
  "use strict";

  const STORAGE_KEY = "leadScraper.leads";
  const MAX_STORED = 2000;

  const state = {
    leads: [],
    current: [],
    running: false,
  };

  const el = (id) => document.getElementById(id);

  function parseLines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }

  function setStatus(message, kind) {
    const node = el("status");
    node.textContent = message || "";
    node.className = `status ${kind || ""}`.trim();
  }

  function setProgress(done, total) {
    const percent =
      total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    el("progressBar").style.width = `${percent}%`;
  }

  function showErrors(errors) {
    const box = el("errors");
    box.innerHTML = "";

    if (!errors || !errors.length) return;

    for (const error of errors.slice(0, 20)) {
      const paragraph = document.createElement("p");
      const source = document.createElement("strong");
      source.textContent = error.source || "Error";
      paragraph.append(source, ` — ${error.message || "Unknown error"}`);
      box.append(paragraph);
    }

    if (errors.length > 20) {
      const more = document.createElement("p");
      more.textContent = `Plus ${errors.length - 20} more error(s).`;
      box.append(more);
    }
  }

  function buildTableHead() {
    const head = el("leadsHead");
    head.innerHTML = "";

    for (const column of LeadCore.LEAD_COLUMNS) {
      const heading = document.createElement("th");
      heading.textContent = column;
      head.append(heading);
    }
  }

  function renderTable() {
    const leads = state.leads || [];
    el("leadCount").textContent = String(leads.length);
    el("empty").hidden = leads.length > 0;
    el("tableWrap").hidden = leads.length === 0;

    const body = el("leadsBody");
    body.innerHTML = "";

    for (const lead of leads) {
      const row = document.createElement("tr");
      const values = [
        lead.name || "—",
        (lead.emails || []).join("; ") || "—",
        (lead.phones || []).join("; ") || "—",
        (lead.addresses || []).join("; ") || "—",
        (lead.websites || []).join("; ") || "—",
        (lead.categories || []).join("; ") || "—",
        lead.rating === null || lead.rating === undefined ? "—" : lead.rating,
        lead.reviews === null || lead.reviews === undefined
          ? "—"
          : lead.reviews,
        lead.visibility || "Unknown",
        lead.source || "—",
        lead.placeId || "—",
        lead.sourceUrl || "—",
        lead.notes || "—",
      ];

      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.append(cell);
      }

      body.append(row);
    }
  }

  async function loadLeads() {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    state.leads = Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
    state.current = state.leads;
    renderTable();
  }

  async function persistLeads(leads) {
    const stored = leads.slice(0, MAX_STORED);
    await chrome.storage.local.set({ [STORAGE_KEY]: stored });
    state.leads = stored;
    state.current = stored;
    renderTable();
    return stored;
  }

  function waitForTab(tabId, timeoutMs) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(
        () => finish(new Error("Tab load timed out.")),
        timeoutMs,
      );

      function finish(error) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        chrome.tabs.onUpdated.removeListener(onUpdated);
        if (error) reject(error);
        else resolve();
      }

      function onUpdated(id, changeInfo) {
        if (id === tabId && changeInfo.status === "complete") finish();
      }

      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs
        .get(tabId)
        .then((tab) => {
          if (tab.status === "complete") finish();
        })
        .catch(() => finish(new Error("The tab could not be opened.")));
    });
  }

  async function scrapeUrlInPage(url) {
    const tab = await chrome.tabs.create({ url, active: false });

    try {
      await waitForTab(tab.id, 30000);

      let response;
      try {
        response = await chrome.tabs.sendMessage(tab.id, {
          action: "SCRAPE_DATA",
        });
      } catch (_) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"],
        });
        response = await chrome.tabs.sendMessage(tab.id, {
          action: "SCRAPE_DATA",
        });
      }

      if (!response) throw new Error("No data returned from the page.");
      if (response.error) throw new Error(response.error);
      return response;
    } finally {
      chrome.tabs.remove(tab.id).catch(() => {});
    }
  }

  async function placesSearch(query, apiKey, pageSize) {
    const response = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": [
            "places.displayName",
            "places.nationalPhoneNumber",
            "places.websiteUri",
            "places.formattedAddress",
            "places.rating",
            "places.userRatingCount",
            "places.types",
            "places.googleMapsUri",
            "places.id",
          ].join(","),
        },
        body: JSON.stringify({ textQuery: query, pageSize }),
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        `Places API ${response.status}${detail ? `: ${detail.slice(0, 300)}` : ""}`,
      );
    }

    const data = await response.json();
    return data.places || [];
  }

  function selectedMode() {
    const checked = document.querySelector('input[name="mode"]:checked');
    return checked ? checked.value : "websites";
  }

  function syncMode() {
    const mode = selectedMode();
    el("websites").disabled = mode === "maps";
    el("maps").disabled = mode === "websites";
    el("apiKey").closest("label").hidden = mode === "websites";
    el("scrapeWebsites").closest("label").hidden = mode === "websites";
  }

  async function runLeads() {
    if (state.running) return;

    const mode = selectedMode();
    const websites = mode === "maps" ? [] : parseLines(el("websites").value);
    const maps = mode === "websites" ? [] : parseLines(el("maps").value);
    const apiKey = el("apiKey").value.trim();

    if (!websites.length && !maps.length) {
      setStatus(
        "Add at least one website URL or Maps search term/place URL.",
        "error",
      );
      return;
    }

    if (
      maps.length &&
      !apiKey &&
      !websites.length &&
      !maps.some((value) => /^https?:\/\//i.test(value))
    ) {
      setStatus(
        "Maps search needs a Google Places API key. Add a key, or paste Maps place URLs.",
        "error",
      );
      return;
    }

    const limit = Math.min(2000, Math.max(1, Number(el("limit").value) || 200));
    el("limit").value = String(limit);

    state.running = true;
    el("run").disabled = true;
    el("run").textContent = "Running...";
    setStatus(`Starting ${websites.length + maps.length} source(s)...`);
    setProgress(0, websites.length + maps.length);
    showErrors([]);

    const engine = LeadEngine.createLeadEngine({
      scrapeUrl: scrapeUrlInPage,
      placesSearch,
      loadLeads: async () => {
        const data = await chrome.storage.local.get(STORAGE_KEY);
        return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
      },
      saveLeads: async (leads) => {
        await chrome.storage.local.set({
          [STORAGE_KEY]: leads.slice(0, MAX_STORED),
        });
      },
    });

    try {
      const result = await engine.runLeads(
        {
          websites,
          maps,
          placesApiKey: apiKey,
          scrapeMapWebsites: el("scrapeWebsites").checked,
          dedupe: el("dedupe").checked,
          limit,
        },
        (event) => {
          setProgress(event.done, event.total);
          setStatus(
            `${event.phase === "done" ? "Finishing" : "Running"}: ${event.done}/${event.total} source(s) · ${event.totalLeads} lead(s) in this run.`,
          );
        },
      );

      await persistLeads(result.leads);
      state.current = result.runLeads || result.leads;
      renderTable();
      setStatus(
        `Done — ${result.count} saved lead(s), ${result.added} new/updated this run.` +
          (result.errors.length
            ? ` (${result.errors.length} warning(s) below.)`
            : ""),
        result.errors.length ? "" : "success",
      );
      showErrors(result.errors);
    } catch (error) {
      setStatus(`Run failed: ${error.message || error}`, "error");
    } finally {
      state.running = false;
      el("run").disabled = false;
      el("run").textContent = "Run leads";
    }
  }

  async function clearLeads() {
    if (!state.leads.length) {
      setStatus("No saved leads to clear.");
      return;
    }

    if (!window.confirm("Delete all saved leads? This cannot be undone."))
      return;

    await chrome.storage.local.set({ [STORAGE_KEY]: [] });
    state.leads = [];
    state.current = [];
    renderTable();
    setStatus("Saved leads cleared.", "success");
  }

  function csvCell(value) {
    const text = String(value === null || value === undefined ? "" : value);
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }

  function buildLeadCsv(leads) {
    const lines = [LeadCore.LEAD_COLUMNS.map(csvCell).join(",")];
    for (const lead of leads)
      lines.push(LeadCore.leadRow(lead).map(csvCell).join(","));
    return `\ufeff${lines.join("\r\n")}`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function fileNameFor(leads, extension) {
    const stamp = new Date().toISOString().slice(0, 10);
    return `leads-${stamp}.${extension}`;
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

  function exportCsv(leads) {
    downloadBlob(
      new Blob([buildLeadCsv(leads)], { type: "text/csv;charset=utf-8" }),
      fileNameFor(leads, "csv"),
    );
  }

  async function exportXlsx(leads) {
    await loadVendor("xlsx.full.min.js");

    const sheet = XLSX.utils.aoa_to_sheet([
      LeadCore.LEAD_COLUMNS,
      ...leads.map((lead) => LeadCore.leadRow(lead)),
    ]);
    sheet["!cols"] = [24, 30, 24, 40, 34, 28, 10, 10, 14, 12, 20, 40, 30];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "Leads");
    const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
    downloadBlob(new Blob([buffer]), fileNameFor(leads, "xlsx"));
  }

  async function exportDocx(leads) {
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
              text: "Lead Scraper — Leads",
              bold: true,
              size: 32,
            }),
            new Paragraph({
              text: `Generated: ${new Date().toLocaleString()}`,
            }),
            new Paragraph({ text: `Leads: ${leads.length}` }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  children: LeadCore.LEAD_COLUMNS.map(
                    (header) =>
                      new TableCell({
                        children: [new Paragraph({ text: header, bold: true })],
                      }),
                  ),
                }),
                ...leads.map(
                  (lead) =>
                    new TableRow({
                      children: LeadCore.leadRow(lead).map(
                        (value) =>
                          new TableCell({
                            children: [
                              new Paragraph({ text: String(value ?? "") }),
                            ],
                          }),
                      ),
                    }),
                ),
              ],
            }),
          ],
        },
      ],
    });

    const blob = await Packer.toBlob(doc);
    downloadBlob(blob, fileNameFor(leads, "docx"));
  }

  async function exportPdf(leads) {
    await loadVendor("jspdf.umd.min.js");
    await loadVendor("jspdf.plugin.autotable.min.js");

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4",
    });

    doc.setFontSize(16);
    doc.text("Lead Scraper — Leads", 24, 24);
    doc.setFontSize(8);
    doc.text(
      `Generated: ${new Date().toLocaleString()} · Leads: ${leads.length}`,
      24,
      36,
    );

    doc.autoTable({
      startY: 46,
      head: [LeadCore.LEAD_COLUMNS],
      body: leads.map((lead) => LeadCore.leadRow(lead)),
      theme: "grid",
      styles: { fontSize: 6, cellPadding: 2, overflow: "linebreak" },
      headStyles: {
        fillColor: [31, 56, 100],
        textColor: 255,
        fontStyle: "bold",
      },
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
    downloadBlob(blob, fileNameFor(leads, "pdf"));
  }

  async function handleExport() {
    const leads =
      el("exportScope").value === "current" ? state.current : state.leads;
    if (!leads.length) {
      setStatus("No leads to export.", "error");
      return;
    }

    const format = el("exportFormat").value;

    try {
      if (format === "xlsx") await exportXlsx(leads);
      else if (format === "docx") await exportDocx(leads);
      else if (format === "pdf") await exportPdf(leads);
      else exportCsv(leads);
      setStatus("Export downloaded.", "success");
    } catch (error) {
      setStatus(`Export failed: ${error.message || error}`, "error");
    }
  }

  function init() {
    buildTableHead();
    syncMode();
    loadLeads();

    for (const radio of document.querySelectorAll('input[name="mode"]')) {
      radio.addEventListener("change", syncMode);
    }

    el("run").addEventListener("click", runLeads);
    el("clear").addEventListener("click", clearLeads);
    el("export").addEventListener("click", handleExport);
    el("openPopup").addEventListener("click", () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("popup.html") });
    });
  }

  init();
})();
