---
"@byarcadia-app/ui": minor
---

`UiProvider` takes an optional `pressFeedback`, `{ scale, duration, easing? }`: the press of `Button`, of the HeroUI fallbacks and `plain` variant of `IconButton` and `CapsuleButton`, and of `ScrollHeader`'s title, the same depth at every width. Liquid Glass keeps its native press, and without `pressFeedback` every pressable presses as HeroUI does. `ScrollHeader` takes `titleAccessibilityLabel` and `onTitleArrivedChange`. `ScreenLayout` takes `padding="sheet"`, whose header sits at the sheet's top edge; a floating header over `scrolls="child"`, whose child reads `useScreenScroll()` for its `onScroll` and the header's reserve; and `scrollRef` with `onContentSizeChange`, to open scrolled to a point.

The change breaks no app: every prop, shape and hook is new, `scrolls` still takes a `boolean`, and each screen renders as on 0.6.0. Two things reach an app without a line of its own. A `ScrollHeader` title that takes a tap scales on press, with HeroUI's default 0.985 where the app sets no `pressFeedback`, where 0.6.0 gave it no press feedback. `ScreenPadding` gains `"sheet"`, so an app's own exhaustive `switch` or `Record<ScreenPadding, …>` over it takes the new member. A throw from `onTitleArrivedChange` reaches `UiProvider`'s `onError` as `"titleArrivedChange"`.
