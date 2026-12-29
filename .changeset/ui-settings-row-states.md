---
"@byarcadia-app/ui": minor
---

`SettingsRow` takes `isDisabled`, which mutes the title, takes no press and tells VoiceOver that the row is dimmed.

A row with neither `onPress` nor a `control`, such as "Last copy, Dec 12", reads as text in VoiceOver, not as a button that does nothing. Nothing breaks: no export or prop changes, and no code has to change. A row that should read as a button all the same passes `accessibilityRole="button"`, and a test that finds such a row by its `button` role finds it as `text`.
