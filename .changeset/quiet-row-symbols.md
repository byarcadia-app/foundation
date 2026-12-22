---
"@byarcadia-app/ui": patch
---

`SettingsRow` names itself to VoiceOver by its `title`, `subtitle` and `value`, so it no longer reads the name of the symbol of its `icon`, `suffix` or `control`. A row whose `control` shows words of its own passes them in `accessibilityLabel`.
