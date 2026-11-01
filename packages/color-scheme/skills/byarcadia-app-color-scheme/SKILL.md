---
name: byarcadia-app-color-scheme
description: Set up, use and upgrade @byarcadia-app/color-scheme, the person's light, dark or system colour scheme for a byArcadia Expo Router app on Uniwind. createColorScheme keeps the choice in the app's storage, applyStoredColorScheme paints it before the first frame, setColorScheme writes and paints a new one, and useColorScheme reads the scheme painted and the choice behind it. Use when the app adds an appearance setting or a light/dark picker; when it calls Uniwind.setTheme, useUniwind or React Native's useColorScheme to read or switch the scheme; when it gates a native prop or a tint on dark mode; or when it bumps @byarcadia-app/color-scheme to a version with breaking changes.
---

# @byarcadia-app/color-scheme

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/color-scheme`. Its README sections below are copied from that
version's README.

## When to reach for it

- The person picks light, dark or the system's scheme, and the choice survives a restart.
- A screen reads whether the app is dark, for what a `dark:` class cannot reach.
- A picker ticks the person's choice, `system` included.

Call Uniwind directly for anything else: `withUniwind`, `ScopedTheme`, `useCSSVariable`, or a theme
of the app's own beyond light and dark.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and what it imports at module
     scope;
   - `package.json`, for `uniwind`, `@byarcadia-app/storage` and `@byarcadia-app/color-scheme`;
   - the app's storage registry, and each call of `Uniwind.setTheme`, `useUniwind` and React
     Native's `useColorScheme`.
2. Install with pnpm, as the Setup section below shows. An app without Uniwind sets it up by its
   guide first.
3. Add a `colorScheme` entry to the storage registry, parsed with `z.enum(COLOR_SCHEMES)` and
   `"system"` by default, and create the controls in `src/utils/color-scheme.ts`.
4. Call `applyStoredColorScheme()` at module scope in the root layout, before anything renders.
5. Replace each `Uniwind.setTheme` the app runs for the person's choice with `setColorScheme`, and
   each read of the scheme with `useColorScheme()`. A picker ticks `selectedScheme`.
6. Run the app's type check, then the app. Pick dark, restart the app: its first frame is dark.

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#createcolorscheme -->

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

<!-- /README.md#createcolorscheme -->

<!-- README.md#usecolorscheme -->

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

<!-- /README.md#usecolorscheme -->

## Errors

The Package has no error of its own to report or show. `Uniwind.setTheme` throws on a theme the app
has not registered, which `"light"` and `"dark"` always are.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/color-scheme/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/color-scheme@<version>`. While the Package
   is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
