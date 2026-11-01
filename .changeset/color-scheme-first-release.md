---
"@byarcadia-app/color-scheme": minor
---

First release. `createColorScheme({ storage })` takes the app's read and write of the person's
choice, one of `COLOR_SCHEMES`: `system`, `light` or `dark`. `applyStoredColorScheme()` paints the
stored choice through Uniwind before the first frame. `setColorScheme(scheme)` writes a choice, then
paints it. `useColorScheme()` reads the scheme painted, the choice behind it, and whether the app is
dark, and follows the system appearance live under `system`.
