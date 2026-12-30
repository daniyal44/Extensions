# MASTER_PROMPT: PDF Annotator

**Extension Name:** PDFHighlighter – In-Browser PDF Annotation

## Requirements
- Detect when a PDF is loaded in Chrome's PDF viewer (usually `chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai`).
- Provide toolbar buttons: Highlight, Underline, Note.
- On choosing Highlight, the user can select text in the PDF (via the text layer) and apply a yellow highlight (persist it).
- On Note, the user can click a point and type a comment box.
- Save annotations by rewriting the PDF stream with markup or by storing them in `chrome.storage` to reapply on page reload. (Persisting in the PDF is ideal but complex; a sidecar JSON is acceptable.)
- Allow exporting the annotated PDF as a file (if possible) or copying notes.

## User Stories
- As a researcher, I want to highlight important sentences in PDFs directly in Chrome.

## UX
- Overlay an annotation bar at the top of the PDF viewer with icons.

## Architecture
- **Manifest V3:** content script targeting PDF extension pages, background for storage.
- **Content script:** uses the PDF.js DOM to overlay highlights and notes (this might require injecting a custom layer).
- **Service worker:** stores annotation data keyed by PDF URL or hash.

## Permissions
`file://*` (for file PDFs) and `<all_urls>`.

## Error Handling
- If the PDF is scanned (no text layer), disable text-based annotation.

## Accessibility
- Annotations should be navigable (e.g. note popups accessible via Tab).

## Tests
- Highlight a sentence, refresh the page, and verify the highlight persists.
- Add a note and ensure it opens again on reload.

## Done
- Users can mark up PDFs in Chrome and see their annotations on return visits.
