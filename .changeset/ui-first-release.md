---
"@byarcadia-app/ui": minor
---

First release. `UiProvider` takes the app's `Haptics`, its `expo-glass-effect` and `expo-symbols`
modules, its expo-router `router` and its labels; a component rendered outside it throws.
`IconButton` is an icon-only button on iOS 26 Liquid Glass, in the colour scheme Uniwind paints,
and falls back to HeroUI's `Button` below iOS 26, on a beta without the glass API and under Reduce
Transparency. It plays a light haptic at 44 pt and a medium one at 56 pt. `GlassChromeDisc` is the
bare disc and `useLiquidGlass` says whether glass renders. `IconSymbol` tints an SF Symbol with a
HeroUI theme colour. `@byarcadia-app/ui/styles` points Uniwind at the Package's build. The Package
re-exports `@byarcadia-app/accessibility`, `@byarcadia-app/haptics` and
`@byarcadia-app/color-scheme`, and ships an agent skill for Consumer Apps.
