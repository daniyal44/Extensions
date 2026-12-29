function extractData() {
    const bodyText = document.body.innerText;

    const emails = bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/g) || [];
    const phones = bodyText.match(/(\+?\d{1,3}[-.\s]?)?\d{10,14}/g) || [];

    const company =
        document.querySelector("meta[property='og:site_name']")?.content ||
        document.title;

    return {
        company: company,
        emails: [...new Set(emails)],
        phones: [...new Set(phones)],
        url: window.location.href
    };
}

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.action === "SCRAPE_DATA") {
        sendResponse(extractData());
    }
});