---
"@byarcadia-app/ui": patch
---

Three defects seen on a simulator are fixed. Nothing breaks.

- At the accessibility text sizes `Button` grows with its label, which HeroUI's fixed height cuts off, and `@byarcadia-app/ui/styles` centres a wrapped label.
- `ScreenState.Title` grows as an iOS `title2` does, so a long word stays on one line.
- A `ScreenLayout` with `scrolls={false}` under a native header adds no top inset, which left an empty band under an opaque bar. Such a screen needs an opaque bar: on iOS 26 set `headerTransparent: false` on it, or leave `scrolls` at its default, or its top lies under the bar and the status bar.
