# Native bar and form sheet options

Plain option objects; `ui` imports no router. The app spreads them into its own `options`.

```tsx
<Stack.Screen options={{ ...useBarOptions(), ...useBarMaterial(true), title }} />
<Stack screenOptions={{ ...useScreenOptions(), ...useBarOptions({ variant: "clear" }) }} />
<Stack screenOptions={useBarOptions({ variant: "sheet" })} />
<Stack screenOptions={{ ...useBarOptions({ variant: "clear-sheet" }), ...useBarMaterial(true) }} />
<Stack.Screen name="date" options={useFormSheetOptions({ cornerRadius: 34 })} />
<Stack.Screen name="columns" options={useFormSheetOptions({ detents: [0.6, 1] })} />
```

- `useBarOptions({ variant? })`: back button `minimal`, title, large title and tint in
  `--color-foreground`. The `variant` is the bar's ground:
  - `"default"`: the system's own.
  - `"clear"`: transparent with no hairline, such as a tab's bar at rest. It draws no material: once
    content runs under the bar, set `headerBlurEffect` from `barMaterial(true, useLiquidGlass())`.
    Do not spread `useBarMaterial(false)` after it, which makes the bar opaque.
  - `"sheet"`: for the `Stack` in a sheet. The bar and its screens' `contentStyle` take
    `--color-overlay`, with no hairline. Spread it after `useScreenOptions()`, or leave that out.
  - `"clear-sheet"`: for the `Stack` in a sheet whose pages scroll under the bar. The screens'
    `contentStyle` takes `--color-overlay` as on `"sheet"`, and the bar is transparent as on
    `"clear"`, so it draws no material either: spread `useBarMaterial(true)` after it. The order
    with `useScreenOptions()` is that of `"sheet"`.
- `useSearchBarOptions()`: `headerSearchBarOptions` with tint, text and hint colours from the theme.
  The app adds its own `placement` and callbacks.
- `useBarMaterial(isCovering)`: pass `true` for a screen whose content scrolls under the bar. The bar
  turns transparent, and takes a `systemChromeMaterial` blur below iOS 26 or under Reduce
  Transparency; under Liquid Glass the system draws the bar, so no blur. `barMaterial(isCovering,
  isGlass)` is the same without a hook; `isGlass` is required.
- `useFormSheetOptions({ cornerRadius?, detents?, hasGrabber? })`: `formSheet` on the
  `--color-overlay` background. `detents` is `"fitToContents"` by default, or the heights the sheet
  rests at, ascending shares from 0 to 1. `hasGrabber` is `true` by default. The title and the
  toolbar stay the app's, and [`SheetFrame`](sheet-frame.md) frames the content.

## The navigation theme

The options above colour a bar. Whether it draws light or dark is not theirs to say: expo-router
takes that, and the ground of an opaque bar, from its navigation theme, which stays light until the
app gives it one. A native header then stays white in dark mode. The app wraps its root `Stack` in
expo-router's `ThemeProvider`, in the scheme that `createColorScheme` paints
([Color scheme](color-scheme.md#color-scheme)). The status bar needs a screen option of its own:
without a `statusBarStyle`, a scheme chosen in the app can leave it black on the dark ground of a
pushed screen.

```tsx
// src/providers/navigation-theme.tsx
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import type { ReactNode } from "react";

import { useColorScheme } from "@/infra/color-scheme";

export function NavigationTheme({ children }: { children: ReactNode }) {
  const { isDark } = useColorScheme();

  return <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>{children}</ThemeProvider>;
}

export function useStatusBarOptions(): { statusBarStyle: "light" | "dark" } {
  const { isDark } = useColorScheme();

  return { statusBarStyle: isDark ? "light" : "dark" };
}
```

```tsx
// src/app/_layout.tsx
import { useBarOptions, useScreenOptions } from "@byarcadia-app/ui";
import { Stack } from "expo-router";

import { applyStoredColorScheme } from "@/infra/color-scheme";
import { NavigationTheme, useStatusBarOptions } from "@/providers/navigation-theme";
import { UiProviders } from "@/providers/ui-providers";

applyStoredColorScheme();

export default function RootLayout() {
  const screenOptions = useScreenOptions();
  const barOptions = useBarOptions();
  const statusBarOptions = useStatusBarOptions();

  return (
    <UiProviders>
      <NavigationTheme>
        <Stack screenOptions={{ ...screenOptions, ...barOptions, ...statusBarOptions }} />
      </NavigationTheme>
    </UiProviders>
  );
}
```

One theme reaches every navigator below it. `useBarOptions()` stays on each `Stack` that shows a
header: without it the back button takes the theme's blue.
