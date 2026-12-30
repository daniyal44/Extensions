# MASTER_PROMPT: Language Learning Tooltip + Flashcards

**Extension Name:** LinguaAid – In-Page Translator & Flashcards

## Requirements
- Detect the page language (via HTML `lang` or a user setting).
- On text selection, show a tooltip: the translation into the user's native language (via the Google Translate API or an offline dictionary).
- Provide an "Add to Flashcards" button in the tooltip.
- Maintain a flashcard set in storage; show a daily quiz in the extension popup or as a badge.
- Quiz mode: randomly pick saved words/phrases and ask the user to recall the meaning.

## User Stories
- As a user learning Spanish, I select "gato" and see "cat" along with a button to save it.

## UX
- Tooltip styled like a small note (white background, drop shadow) near the selection.
- Flashcard popup with a "Quiz" button and a reveal-answer feature.

## Architecture
- **Manifest V3:** content script runs on all pages.
- **Content script:** on the text-selection event, call the translation API and display a tooltip DOM.
- **Service worker:** store flashcards, schedule a daily reminder badge or notification to quiz.
- **Permissions:** `"activeTab"` and a host permission for the translation API if used.

## Data Model
```js
{
  flashcards: [
    { original: "palabra", translation: "word" },
    ...
  ]
}
```

## Error Handling
- If no translation is found (e.g. a proper noun), handle it gracefully.

## Accessibility
- Tooltip text must be readable by screen readers (use `aria-label`).

## Tests
- Select a common word in another language and verify the correct translation appears. Save it to flashcards and ensure it appears in the quiz.

## Done
- Users can translate selections and reinforce vocabulary via quizzes.
