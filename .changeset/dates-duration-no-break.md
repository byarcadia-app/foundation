---
"@byarcadia-app/dates": patch
---

`durationLabel` and `durationChangeLabel` join each count to its unit with a no-break space
(U+00A0) in the `written`, `long` and `short` styles, so a line wraps between the parts, after
`1 h`, and never between a count and its unit. The `spoken` style is unchanged.
