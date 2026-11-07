# @byarcadia-app/ui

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
