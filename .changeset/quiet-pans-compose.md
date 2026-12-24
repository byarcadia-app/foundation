---
"@byarcadia-app/ui": minor
---

`ScreenState` draws the look of a Screen State, such as empty or failed, from parts, as a HeroUI Native component is composed: `ScreenState.Drawing`, `ScreenState.Title`, `ScreenState.Description` and `ScreenState.Actions`, each with a `className`. The drawing, the words and the actions are the app's. VoiceOver reads the title as a heading and skips the drawing, and the state scrolls where its room is less than its content, as at the accessibility text sizes. It stands in a screen's `ScreenLayout` or in a part of one, such as a list's `ListEmptyComponent`. Nothing breaks.
