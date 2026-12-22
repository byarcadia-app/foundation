---
"@byarcadia-app/ui": minor
---

`useBarOptions` takes `variant: "clear-sheet"`, for the `Stack` of a sheet whose pages scroll under
the bar: a transparent bar with no hairline, over screens on `--color-overlay`. An app that spreads
`"clear"` and writes that `contentStyle` by hand passes `"clear-sheet"` and drops the line.
