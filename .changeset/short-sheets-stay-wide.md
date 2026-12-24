---
"@byarcadia-app/ui": patch
---

A `sheet` screen takes the side insets only where the side column covers it: one that starts below
the clock and the Dynamic Island of the folded iPhone Duo, such as a short form sheet, keeps its full
width until the keyboard lifts it to them. A tall sheet, a full screen and a phone without the column
are as before. Nothing breaks: an app drops any side padding of its own for a `ScreenLayout` with
`padding="sheet"`.
