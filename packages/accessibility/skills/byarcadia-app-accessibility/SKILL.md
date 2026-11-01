---
name: byarcadia-app-accessibility
description: Set up, use and upgrade @byarcadia-app/accessibility, live Reduce Motion and Reduce Transparency for a byArcadia Expo Router app. useReduceMotion and useReduceTransparency follow each setting as the person changes it, and ReduceMotionBridge carries a Reduce Motion change after launch to Reanimated. Use when the app gates motion, a glass or a blur effect on an accessibility setting; when it reaches for AccessibilityInfo or Reanimated's useReducedMotion to do so; when it sets HeroUI Native's animation config; or when it bumps @byarcadia-app/accessibility to a version with breaking changes.
---

# @byarcadia-app/accessibility

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/accessibility`. Its README sections below are copied from that
version's README.

## When to reach for it

- A component skips or shortens motion while the person asks the system to reduce it, and follows a
  change without a restart.
- A glass or blur effect falls back to a solid surface under iOS Reduce Transparency.
- The app's Reanimated animations follow Reduce Motion changed after launch.

Call `AccessibilityInfo` directly for any other setting, such as a screen reader or bold text.
Reanimated's `useReducedMotion` alone gives only the value at launch.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and the providers it renders;
   - `package.json`, for `react-native-reanimated`, `heroui-native` and
     `@byarcadia-app/accessibility`;
   - each use of `useReducedMotion`, `isReduceMotionEnabled` and `isReduceTransparencyEnabled`.
2. Install with pnpm, as the Setup section below shows. An app without Reanimated installs it by its
   guide first; it is a native module, so the development build needs a rebuild.
3. Render `ReduceMotionBridge` once, in the root layout.
4. When the app renders `HeroUINativeProvider`, pass it `useReduceMotion()` as Setup shows.
5. Replace each `useReducedMotion()` that gates the app's own motion with `useReduceMotion()`, and
   each hand-written read of either setting with its hook. Leave the `reduceMotion` option of an
   animation as it is.
6. Run the app's type check, then the app. Turn Reduce Motion on in iOS Settings → Accessibility →
   Motion while it runs: the app follows without a restart.

<!-- README.md#setup -->

## Setup

The app installs Reanimated as its
[guide](https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started) says,
then the Package. It renders `ReduceMotionBridge` once, in its root layout, and hands
`useReduceMotion()` to HeroUI Native's provider.

```bash
pnpm add @byarcadia-app/accessibility
```

```tsx
// src/app/_layout.tsx
import { ReduceMotionBridge, useReduceMotion } from "@byarcadia-app/accessibility";
import { Stack } from "expo-router";
import { HeroUINativeProvider } from "heroui-native";

export default function RootLayout() {
  const isReduceMotion = useReduceMotion();

  return (
    <>
      <ReduceMotionBridge />
      <HeroUINativeProvider config={isReduceMotion ? { animation: "disable-all" } : undefined}>
        <Stack />
      </HeroUINativeProvider>
    </>
  );
}
```

HeroUI turns its animations off when Reanimated's launch value asks to reduce motion, or when its
`animation` config is `"disable-all"`. The config carries Reduce Motion turned on after launch. Turned
off after a launch with it on, HeroUI's animations stay off until the next launch.

| peer dependency           | version |
| ------------------------- | ------- |
| `react`                   | ^19.0.0 |
| `react-native`            | >= 0.86 |
| `react-native-reanimated` | ^4.0.0  |

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

<!-- /README.md#setup -->

<!-- README.md#usereducemotion -->

## useReduceMotion

`useReduceMotion()` returns whether the system asks to reduce motion, and renders again when the
person changes the setting.

- Each mount reads `AccessibilityInfo.isReduceMotionEnabled()` and listens for
  `reduceMotionChanged`. A change heard while the read is in flight wins over its answer.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts from Reanimated's `useReducedMotion()`, the value at launch.
- Read it for motion the app runs outside Reanimated, and for HeroUI's config, as Setup shows. A
  Reanimated animation on the default `ReduceMotion.System` follows
  [`ReduceMotionBridge`](#reducemotionbridge) without it.

<!-- /README.md#usereducemotion -->

<!-- README.md#usereducetransparency -->

## useReduceTransparency

`useReduceTransparency()` returns whether iOS asks to reduce transparency, and renders again when
the person changes the setting. On Android it is always `false`: React Native answers the read with
`false` and never fires the event.

- Each mount reads `AccessibilityInfo.isReduceTransparencyEnabled()` and listens for
  `reduceTransparencyChanged`. A change heard while the read is in flight wins over its answer.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts at `false`: a one-frame flash of the effect costs a person who
  wants it nothing.
- Gate a glass or blur effect on it. `isLiquidGlassAvailable()` from `expo-glass-effect` checks only
  that the components exist, so it may stay `true` while Reduce Transparency is on.

<!-- /README.md#usereducetransparency -->

<!-- README.md#reducemotionbridge -->

## ReduceMotionBridge

`<ReduceMotionBridge />` renders nothing on screen. Render it once, in the root layout.

Reanimated reads Reduce Motion once, at launch, so its animations on the default
`ReduceMotion.System` keep the launch value. While the setting differs from that value, the bridge
mounts Reanimated's `ReducedMotionConfig` with `ReduceMotion.Always` or `ReduceMotion.Never`. When
the setting returns to the launch value, the bridge unmounts it, and Reanimated's own value is the
right one again.

It mounts nothing while the setting holds its launch value: a mounted `ReducedMotionConfig` logs a
warning on every development launch.

<!-- /README.md#reducemotionbridge -->

## Errors

The Package has no error of its own to report or show.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/accessibility/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/accessibility@<version>`. While the Package
   is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
