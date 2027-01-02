---
"@byarcadia-app/backup": patch
---

When the app closes during a restore before `onRestored` has returned, the next launch calls
`onRestored("copy")`, so what the app sets there follows the restored rows. It may therefore run
twice for one restore: make it safe to run a second time. A throw from it still goes to `onError`,
and no launch repeats it. Not breaking: the options, the results and the stored state keep their
shape.
