# @byarcadia-app/accessibility

Reduce Motion and Reduce Transparency for Expo apps, live. React Native answers each setting
asynchronously, and Reanimated reads Reduce Motion once, at launch. The two hooks start from the best
value at hand and follow every change after it, and `ReduceMotionBridge` carries a change to
Reanimated's animations.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/shared-hooks/use-reduce-motion.ts`, `src/shared-hooks/use-reduce-transparency.ts`, and the
Reduce Motion bridge in `src/shared-components/providers/app-provider/app-provider.tsx`. Grateful Me
keeps its own copy.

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

## ReduceMotionBridge

`<ReduceMotionBridge />` renders nothing on screen. Render it once, in the root layout.

Reanimated reads Reduce Motion once, at launch, so its animations on the default
`ReduceMotion.System` keep the launch value. While the setting differs from that value, the bridge
mounts Reanimated's `ReducedMotionConfig` with `ReduceMotion.Always` or `ReduceMotion.Never`. When
the setting returns to the launch value, the bridge unmounts it, and Reanimated's own value is the
right one again.

It mounts nothing while the setting holds its launch value: a mounted `ReducedMotionConfig` logs a
warning on every development launch.

## Testing

The Package ships no `./testing` entry. A Consumer App's tests swap `react-native` and
`react-native-reanimated` whole, as any React Native test on Node does, because the app's own code
calls far more of them than this Package. The swap holds what the Package calls:

| peer                      | the Package calls                                                                               |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `react-native`            | `AccessibilityInfo`: `isReduceMotionEnabled`, `isReduceTransparencyEnabled`, `addEventListener` |
| `react-native-reanimated` | `useReducedMotion`, `ReducedMotionConfig` and `ReduceMotion`                                    |

Reanimated's own mock, `react-native-reanimated/mock`, holds all three: its `useReducedMotion`
returns `false`, and its `ReducedMotionConfig` renders nothing.

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-accessibility/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router
app and the migration between versions, for the version installed. Link it into the app's
`.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
