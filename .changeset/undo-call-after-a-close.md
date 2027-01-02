---
"@byarcadia-app/backup": patch
---

When the app closes during an undo, after the rows are back and before `onRestored("undo")` has
returned, the next launch calls it and returns the switch to where the undo puts it. It may
therefore run twice for one undo: make it safe to run a second time. A throw from it still goes to
`onError`, and no launch repeats it. Not breaking: the options and results keep their shape. The
stored state and `BackupState` gain `unfinishedUndo`, which a state stored without it reads as
`null`; an app that builds a `BackupState` by hand adds `unfinishedUndo: null`.
