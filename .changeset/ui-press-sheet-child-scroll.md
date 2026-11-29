---
"@byarcadia-app/ui": minor
---

`UiProvider` takes an optional `pressFeedback`, `{ scale, duration, easing? }`: the press of `Button`, of the HeroUI fallbacks and `plain` variant of `IconButton` and `CapsuleButton`, and of `ScrollHeader`'s title, the same depth at every width. Liquid Glass keeps its native press, and without `pressFeedback` every pressable presses as HeroUI does. `ScrollHeader` takes `titleAccessibilityLabel` and `onTitleArrivedChange`. `ScreenLayout` takes `padding="sheet"`, whose header sits at the sheet's top edge; a floating header over `scrolls="child"`, whose child reads `useScreenScroll()` for its `onScroll` and the header's reserve; and `scrollRef` with `onContentSizeChange`, to open scrolled to a point. Every change adds to the API, so it breaks no app.
