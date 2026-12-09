---
"@byarcadia-app/ui": patch
---

`ScreenLayout` keeps every slot clear of the side safe-area insets, in every shape. On iPhone Duo
the status bar and the Dynamic Island run down the trailing edge, so a control in a screen's top
trailing corner, such as a flow header's Skip, a content gear or a sheet's Close, lay under the
status bar. The header, the content, the footer and the FAB now take the left and right insets as a
margin, so the shape's gutter and an app's gutter add to them. `pager`'s content stays edge to edge,
and each `step` page takes the insets. A `sheet` measures its frame in the window and pads only by
its own overlap with the insets. A `ScrollHeader`'s band and the footer's layers still run to the
screen's edges. No export changes, so nothing breaks at compile time. An app that cleared the side
insets on its own drops that code, or its slots stand in by the inset twice.
