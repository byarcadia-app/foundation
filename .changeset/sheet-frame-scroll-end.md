---
"@byarcadia-app/ui": patch
---

A `SheetFrame` with `fits="content"` and no footer scrolls its content through the home indicator's
inset to the edge of the sheet, and the content still ends clear of it. The scroll area ended above
the inset, and the blank strip there could hide that a line was left, as on a folded iPhone Duo. The
height of the sheet stays the same. The skill also says how an absolute child of a `SheetFrame` keeps
clear of the side insets. Nothing breaks.
