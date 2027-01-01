# Color scheme

Part of the `byarcadia-app-ui` skill. Read it to add a colour scheme picker, to read the scheme in a screen, or to read a palette colour for a native prop.

## Contents

- [Color scheme](#color-scheme)
  - [useColorScheme](#usecolorscheme)
- [Palette colours](#palette-colours)

## Color scheme

`createColorScheme(storage)` keeps the person's colour scheme, light, dark or the system's, in the
app's storage on [Uniwind](https://uniwind.dev). It paints the stored choice before the first
frame, and gives a hook that reads both the scheme painted and the choice behind it. The app keeps
the choice wherever it keeps its settings, here in
[`@byarcadia-app/storage`](https://github.com/byarcadia-app/foundation/tree/main/packages/storage#readme),
and passes `createColorScheme` a read and a write. The choice is another entry of the same
registry:

```ts
// src/infra/storage/index.ts
import { COLOR_SCHEMES } from "@byarcadia-app/ui";

export const { getStored, setStored, useStored } = createStorage(mmkv, {
  colorScheme: { key: "@my-app/color-scheme", schema: z.enum(COLOR_SCHEMES), default: "system" },
});
```

```ts
// src/infra/color-scheme/index.ts
import { createColorScheme } from "@byarcadia-app/ui";

import { getStored, setStored } from "@/infra/storage";

export const { applyStoredColorScheme, useColorScheme } = createColorScheme({
  read: () => getStored("colorScheme"),
  write: (scheme) => setStored("colorScheme", scheme),
});
```

The root layout paints the stored choice at module scope, before anything renders:

```tsx
// src/app/_layout.tsx
import { Stack } from "expo-router";

import { applyStoredColorScheme } from "@/infra/color-scheme";

applyStoredColorScheme();

export default function RootLayout() {
  return <Stack />;
}
```

A native header and the status bar take the scheme only once the root layout hands it to
expo-router, as [The navigation theme](native-options.md#the-navigation-theme) shows. The app
config sets `userInterfaceStyle: "automatic"`: Expo's default is `"light"`, which pins the app
there.

`ColorScheme` is one of `COLOR_SCHEMES`: `"system"`, `"light"` and `"dark"`, in the order a picker
lists them. `system` is no choice of a scheme: the app follows the system appearance. A storage
entry parses the stored value with `z.enum(COLOR_SCHEMES)` and reads `"system"` by default, which
is also where Uniwind starts. The Package hands `read()` to Uniwind unchecked, and
`Uniwind.setTheme` throws on a theme it does not know, before anything renders: parse the value,
never cast it.

| function                   | what it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `applyStoredColorScheme()` | reads the stored choice and hands it to `Uniwind.setTheme` |
| `useColorScheme()`         | the scheme painted, the choice and the writer, live        |

- Call `applyStoredColorScheme()` once, at module scope in the root layout. It needs no splash gate:
  MMKV reads synchronously, so the first frame is already in the stored scheme. A `read` must answer
  synchronously for the same reason.
- After the app clears the stored choice without a restart, call `applyStoredColorScheme()` again: it
  paints the default, `system`. A "delete all data" that restarts the app needs no such call.

### useColorScheme

`useColorScheme()` reads Uniwind's `useUniwind()`, and renders again when the scheme or the choice
changes:

| field            | type                            |                                                        |
| ---------------- | ------------------------------- | ------------------------------------------------------ |
| `colorScheme`    | `ThemeName`                     | the theme painted; under `system`, the system's scheme |
| `selectedScheme` | `ThemeName \| "system"`         | the choice, `system` included: what a picker ticks     |
| `isDark`         | `boolean`                       | whether the theme painted is `dark`                    |
| `setColorScheme` | `(scheme: ColorScheme) => void` | writes the choice, then hands it to `Uniwind.setTheme` |

- `setColorScheme` is the one writer of the choice, the same function on every render. A direct
  `Uniwind.setTheme` paints a scheme that the next launch forgets.
- Under `system`, `colorScheme` follows the system appearance as the person switches it, and
  `selectedScheme` stays `system`. A chosen scheme holds over a system change.
- Back to `system` from a chosen scheme, `selectedScheme` is `system` at once, while `colorScheme`
  keeps the chosen one until React Native reports the system's scheme in its next appearance event.
- A picker ticks `selectedScheme`, never `colorScheme`: under `system` the two differ.
  React Native's `useColorScheme` gives no choice at all, only a scheme.
- `ThemeName` is Uniwind's, typed from the themes the app registers. With Uniwind's two,
  `colorScheme` is `"light" | "dark"` and `selectedScheme` is a `ColorScheme`.
- Inside Uniwind's `ScopedTheme`, the hook reads the scoped theme as `useUniwind()` does, and
  `selectedScheme` is that theme too. Render a picker outside one.
- Read `isDark` where a class cannot reach: a native prop, a blur tint, the status bar. A
  `dark:` class follows the scheme without it.

## Palette colours

`usePaletteColor(token)` reads a palette token of the app's theme, such as `--color-accent`, as a
string, for a native prop no class reaches: a header's title colour, the tab bar's tint, a
`ScrollView`'s `backgroundColor`. It follows light and dark, and answers `undefined` for a token the
theme does not set, or one that is no colour: a missing token paints nothing, never a guess.

```tsx
const tint = usePaletteColor("--color-accent");

<Stack.Screen options={{ headerTintColor: tint }} />;
```

`usePaletteColors(tokens)` reads several at once, in their order, for a drawing such as an SVG.
Declare `tokens` once, outside the component: Uniwind hands back stale values for one render when
the list changes.

```tsx
const ICON_TOKENS = ["--color-icon-bg", "--color-icon-mark"] as const;

const [background, mark] = usePaletteColors(ICON_TOKENS);
```
