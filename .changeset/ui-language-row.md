---
"@byarcadia-app/ui": minor
---

Exports `LanguageRow`, the settings row "App language" that opens the app's page in iPhone
Settings. It labels itself for VoiceOver, and reports a Settings page iOS cannot open to
`UiProvider`'s `onError` as `ui.languageRow.open`.
