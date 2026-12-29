let scrapedData = null;

document.getElementById("scrape").addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const response = await chrome.tabs.sendMessage(tab.id, {
        action: "SCRAPE_DATA"
    });

    scrapedData = response;
    document.getElementById("output").textContent =
        JSON.stringify(response, null, 2);
});

document.getElementById("export").addEventListener("click", () => {
    if (!scrapedData) return;

    const csv = `
Company,Emails,Phones,URL
"${scrapedData.company}",
"${scrapedData.emails.join(";")}",
"${scrapedData.phones.join(";")}",
"${scrapedData.url}"
`;

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "contacts.csv";
    a.click();
});