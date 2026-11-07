# @byarcadia-app/ui

## 0.2.0

### Minor Changes

- 562ca0a: `ScreenLayout` is a screen's frame. It applies the safe-area insets of four screen shapes,
  `tabbed`, `standalone`, `pager` and `step`, so no screen computes an inset. A `footer` rides the
  keyboard, and the content fades into it while more scrolls below. A `keyboardBlock` keeps a field's
  block whole above the lifted footer, and `useKeyboardSqueeze` gives the points its field gives up.
  The scaffold takes a flow or a floating `header`, a `scrollOffset`, a `fab` and a `background`
  slot for the app's own glow or scene. `screenContentClasses(padding, { flowHeader, footer })`
  gives a child that is itself the scroll view, under `scrolls="child"`, the padding the scaffold
  puts on its own content: under a flow header it drops the top inset, which the header row takes,
  so a list below the header clears the status bar once. A floating header needs the scroll view
  the scaffold renders, so the props type refuses `headerMode="floating"` with `scrolls="child"`.
  The app installs `react-native-keyboard-controller` with `pnpm expo install` and renders
  `HeroUINativeProvider` inside its `KeyboardProvider`; `react-native-safe-area-context` is a peer too. The agent skill
  carries the README's ScreenLayout section.

## 0.1.0

### Minor Changes

- 2e6a214: `Button` is HeroUI's `Button`, its props untouched, with the provider's light haptic on each press,
  and `Button.Label` beside it; a disabled one plays none. `BackHeader` is the row above a standalone
  screen: a plain `chevron.left` `IconButton` labelled with the provider's `labels.goBack`, and a slot
  opposite it. Its press goes back when the router can and replaces to `fallbackHref`, `"/"` by
  default, when a deep link opened the screen alone; `onPress` replaces both. `side="end"` puts the
  button in the end corner with no slot. The agent skill carries both README sections.
- 400f4bb: First release. `UiProvider` takes the app's `Haptics`, its `expo-glass-effect` and `expo-symbols`
  modules, its expo-router `router` and its labels; a component rendered outside it throws.
  `IconButton` is an icon-only button on iOS 26 Liquid Glass, in the colour scheme Uniwind paints,
  and falls back to HeroUI's `Button` below iOS 26, on a beta without the glass API and under Reduce
  Transparency. It plays a light haptic at 44 pt and a medium one at 56 pt. `GlassChromeDisc` is the
  bare disc and `useLiquidGlass` says whether glass renders. `IconSymbol` tints an SF Symbol with a
  HeroUI theme colour. `@byarcadia-app/ui/styles` points Uniwind at the Package's build. The Package
  re-exports `@byarcadia-app/accessibility`, `@byarcadia-app/haptics` and
  `@byarcadia-app/color-scheme`, and ships an agent skill for Consumer Apps.
