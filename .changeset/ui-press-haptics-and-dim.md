---
"@byarcadia-app/ui": minor
---

`UiProvider` and `UiProviders` take `hasPressHaptics`. `false` silences the haptic that `Button`,
`IconButton`, `CapsuleButton` and a `ScrollHeader` title play on each press, for an app that plays its
own where the screen changes. Without it they play as before.

Under Reduce Motion those pressables dim while pressed. HeroUI turns its highlight off there together
with the scale, so a press showed nothing. Liquid Glass keeps its native press.
