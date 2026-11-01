# @byarcadia-app/color-scheme

The person's colour scheme for Expo apps on [Uniwind](https://uniwind.dev): light, dark, or the
system's. `createColorScheme` keeps the choice in the app's storage, paints it before the first
frame, and gives a hook that reads both the scheme painted and the choice behind it.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/utils/color-scheme.ts` and `src/shared-hooks/use-color-scheme.ts`. Grateful Me keeps its own
copy.

## Setup

The app installs Uniwind as its [guide](https://docs.uniwind.dev/quickstart) says, then the
Package. It keeps the choice wherever it keeps its settings, here in
[`@byarcadia-app/storage`](https://github.com/byarcadia-app/foundation/tree/main/packages/storage#readme),
and passes `createColorScheme` a read and a write.

```bash
pnpm add @byarcadia-app/color-scheme
```

```ts
// src/utils/color-scheme.ts
import { COLOR_SCHEMES, createColorScheme } from "@byarcadia-app/color-scheme";
import { createStorage } from "@byarcadia-app/storage";
import { z } from "zod";

import { mmkv } from "@/utils/mmkv";

const { getStored, setStored } = createStorage(mmkv, {
  colorScheme: { key: "@my-app/color-scheme", schema: z.enum(COLOR_SCHEMES), default: "system" },
});

export const { applyStoredColorScheme, setColorScheme, useColorScheme } = createColorScheme({
  storage: {
    read: () => getStored("colorScheme"),
    write: (scheme) => setStored("colorScheme", scheme),
  },
});
```

The root layout paints the stored choice at module scope, before anything renders:

```tsx
// src/app/_layout.tsx
import { Stack } from "expo-router";

import { applyStoredColorScheme } from "@/utils/color-scheme";

applyStoredColorScheme();

export default function RootLayout() {
  return <Stack />;
}
```

| peer dependency | version |
| --------------- | ------- |
| `react`         | ^19.0.0 |
| `uniwind`       | ^1.0.0  |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## createColorScheme

`createColorScheme({ storage })` takes where the choice lives:

| field     | type                                                   |                                        |
| --------- | ------------------------------------------------------ | -------------------------------------- |
| `storage` | `{ read: () => ColorScheme; write: (scheme) => void }` | the app's store and key for the choice |

`ColorScheme` is one of `COLOR_SCHEMES`: `"system"`, `"light"` and `"dark"`, in the order a picker
lists them. `system` is no choice of a scheme: the app follows the system appearance. A storage
entry parses the stored value with `z.enum(COLOR_SCHEMES)` and reads `"system"` by default, which
is also where Uniwind starts. The Package hands `read()` to Uniwind unchecked, and
`Uniwind.setTheme` throws on a theme it does not know, before anything renders: parse the value,
never cast it.

It returns:

| function                   | what it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `applyStoredColorScheme()` | reads the stored choice and hands it to `Uniwind.setTheme` |
| `setColorScheme(scheme)`   | writes the choice, then hands it to `Uniwind.setTheme`     |
| `useColorScheme()`         | the scheme painted and the choice, live; see below         |

- Call `applyStoredColorScheme()` once, at module scope in the root layout, as Setup shows. It needs
  no splash gate: MMKV reads synchronously, so the first frame is already in the stored scheme. A
  `read` must answer synchronously for the same reason.
- `setColorScheme` is the one writer of the choice. A direct `Uniwind.setTheme` paints a scheme
  that the next launch forgets.
- After the app clears its storage, as a "delete all data" does, call `applyStoredColorScheme()`
  again: it paints the default, `system`.

## useColorScheme

`useColorScheme()` reads Uniwind's `useUniwind()`, and renders again when the scheme or the choice
changes:

| field            | type                            |                                                           |
| ---------------- | ------------------------------- | --------------------------------------------------------- |
| `colorScheme`    | `ThemeName`                     | the theme painted; under `system`, the system's scheme    |
| `selectedScheme` | `ThemeName \| "system"`         | the choice, `system` included: what a picker ticks        |
| `isDark`         | `boolean`                       | whether the theme painted is `dark`                       |
| `setColorScheme` | `(scheme: ColorScheme) => void` | the function `createColorScheme` returns, on every render |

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

## Testing

The Package ships no `./testing` entry. Uniwind has no native module, and a fake of this Package's
calls alone cannot stand in for it: the app's own code calls far more of it, such as `withUniwind`,
`ScopedTheme` and `useCSSVariable`. Uniwind ships no mock either, so a test that swaps `uniwind`
holds at least what the Package calls:

| peer      | the Package calls                                                         |
| --------- | ------------------------------------------------------------------------- |
| `uniwind` | `Uniwind.setTheme`, and `useUniwind`, for `theme` and `hasAdaptiveThemes` |

The choice reaches the Package only through `storage`, so a test passes a read and a write over a
variable in memory.

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-color-scheme/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app and the migration between versions, for the version installed. Link it into the app's
`.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
