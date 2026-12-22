---
"@byarcadia-app/ui": minor
---

`SwitchRow` and `UsageSwitch` take `offColors`, so an app draws an off switch as its design does: `track` and `thumb`, each a palette token such as `--color-surface-tertiary`, which follows light and dark. The entry exports their type, `SwitchOffColors`. Nothing breaks: a switch without them draws as before.
