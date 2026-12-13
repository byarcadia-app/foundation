---
"@byarcadia-app/ui": minor
---

`SettingsSheet` takes `keyboardBlock`, a ref on the block that holds a field, and keeps that block whole above the keyboard as `ScreenLayout` does. Without it the sheet lifts only the caret, so the foot of a bordered `Input` low on a sheet stays under the keyboard. A `scrolls: "child"` sheet takes none: its content is the scroll view.
