---
"@byarcadia-app/ui": patch
---

A `ScreenLayout` `sheet` pads each side by the part of the side inset that overlaps the sheet, so
its content leaves the same gap to the status bar's edge as to the sheet's other edge. On iPhone
Duo's outer display a page sheet at x 8–458 now pads its right side by 76 pt, not 68 pt plus its
gutter from the wrong edge: React Native measured the sheet at the window's left edge, as its view
tree knows nothing of where iOS presents it. The sheet's edges now come from its laid-out width,
centred in the window as iOS presents it. Nothing changes where the window has no side inset.
