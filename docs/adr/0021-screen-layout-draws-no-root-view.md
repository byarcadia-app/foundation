---
status: accepted
---

# `ScreenLayout` draws no root view, and the `Stack` owns the screen's background

iOS collapses a native large title only when the screen's scroll view is its first native view: react-native-screens follows the first subview of each view to find it. `ScreenLayout` therefore returns its slots as the screen's own children, as the screens of HeroUI Native's example app are built. The footer, the FAB and a floating header are positioned against the screen's container, the background is the `Stack`'s `contentStyle`, and under a native header the scroll view takes iOS's content insets in place of the scaffold's top inset. A top padding of the header's height does not collapse a large title.

## Considered options

- **A `headerMode="native"` that kept the root view for the other modes.** It breaks no app, but it keeps two trees to hold and test, and a screen whose author forgets the mode has a title that stays large, which only a cold launch shows.
- **`expo-router` as a peer, to read the header.** The app hands over `HeaderShownContext` through `UiProvider` instead (ADR 0007).

## Consequences

- `ui` breaks: the app passes `useScreenOptions()` to its `Stack` and `HeaderShownContext` to `UiProvider`, and `className` and `testID` of `ScreenLayout` name the scroll view, or the content that does not scroll.
- `ui` draws the `background` slot and a flow `header` ahead of the scroll view, so a screen with either does not collapse a large title.
- `ui` puts no view around the child of a `scrolls="child"` layout, so the child spreads `useScreenScroll()` to get the insets, the footer's room, `className` and `testID`.
