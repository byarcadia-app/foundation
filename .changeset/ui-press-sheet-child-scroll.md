---
"@byarcadia-app/ui": minor
---

`UiProvider` takes an optional `pressFeedback`, `{ scale, duration, easing? }`: the press of `Button`, of the HeroUI fallbacks and `plain` variant of `IconButton` and `CapsuleButton`, and of `ScrollHeader`'s title, the same depth at every width. Liquid Glass keeps its native press, and without `pressFeedback` every pressable presses as HeroUI does. `ScrollHeader` takes `titleAccessibilityLabel` and `onTitleArrivedChange`. `ScreenLayout` takes `padding="sheet"`, whose header sits at the sheet's top edge; a floating header over `scrolls="child"`, whose child reads `useScreenScroll()` for its `onScroll` and the header's reserve; and `scrollRef` with `onContentSizeChange`, to open scrolled to a point.

Two changes reach an app on 0.6.0 without a line of its own. A `ScrollHeader` title that takes a tap scales on press, with HeroUI's default 0.985 where the app sets no `pressFeedback`; it had no press feedback before. `ScreenPadding` gains `"sheet"`, so an app's exhaustive `switch` or `Record<ScreenPadding, …>` over it needs the new member to type-check.
