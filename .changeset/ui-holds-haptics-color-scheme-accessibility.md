---
"@byarcadia-app/ui": minor
---

**Breaking:** `ui` holds haptics, the colour scheme and the accessibility settings as modules of its own, and the Packages `@byarcadia-app/haptics`, `@byarcadia-app/color-scheme` and `@byarcadia-app/accessibility` leave the repo. `ui` exports `createHaptics`, `createColorScheme`, `COLOR_SCHEMES`, `useReduceMotion`, `useReduceTransparency` and `ReduceMotionBridge` as before, and the app installs one Package for them. Each module carries only what an app uses:

- `createHaptics` takes `HapticsModule` with no type parameter, and `ImpactStyles` and `NotificationTypes` are gone.
- `createColorScheme` takes the `{ read, write }` pair itself, not `{ storage }`. `setColorScheme` comes from `useColorScheme()` alone, and `ColorSchemeConfig` and `ColorSchemeState` are gone.
- `IconButton` takes no `glassEffectStyle`, `useGlass` or `withHaptics`: the glass is `regular`, it renders wherever glass can, and a press plays the size's haptic.
- `BackHeader` takes its `accessibilityLabel` as a required prop, and `UiProvider` takes no `labels`. `UiLabels` and `GlassEffectStyle` are gone.

```diff
- pnpm remove @byarcadia-app/haptics @byarcadia-app/color-scheme @byarcadia-app/accessibility

- import { createHaptics } from "@byarcadia-app/haptics";
+ import { createHaptics } from "@byarcadia-app/ui";

- import { createColorScheme } from "@byarcadia-app/color-scheme";
+ import { createColorScheme } from "@byarcadia-app/ui";

- export const { applyStoredColorScheme, setColorScheme, useColorScheme } = createColorScheme({
-   storage: { read, write },
- });
+ export const { applyStoredColorScheme, useColorScheme } = createColorScheme({ read, write });
+ const { setColorScheme } = useColorScheme();

- import { ReduceMotionBridge } from "@byarcadia-app/accessibility";
+ import { ReduceMotionBridge } from "@byarcadia-app/ui";

- <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router} labels={{ goBack: "Go back" }}>
+ <UiProvider haptics={haptics} glassEffect={GlassEffect} symbols={Symbols} router={router}>

- <BackHeader />
+ <BackHeader accessibilityLabel={t("goBack")} />

- <IconButton icon="plus" accessibilityLabel="Add" useGlass={false} withHaptics={false} />
+ <IconButton icon="plus" accessibilityLabel="Add" />
```
