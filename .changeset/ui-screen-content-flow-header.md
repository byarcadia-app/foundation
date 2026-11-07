---
"@byarcadia-app/ui": patch
---

`screenContentClasses(padding, { flowHeader, footer })` returns the classes `ScreenLayout` puts
on its own content. Under a flow header it drops the top inset, which the header row takes, so a
`scrolls="child"` list below a header clears the status bar once.
