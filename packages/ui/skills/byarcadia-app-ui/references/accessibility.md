# Accessibility

Part of the `byarcadia-app-ui` skill. Read it to gate motion or glass on Reduce Motion or Reduce Transparency.

<!-- README.md#accessibility -->

## Accessibility

Reduce Motion and Reduce Transparency, live. React Native answers each setting asynchronously, and
Reanimated reads Reduce Motion once, at launch. The two hooks start from the best value at hand and
follow every change after it, and `ReduceMotionBridge` carries a change to Reanimated's animations.
`IconButton`, `CapsuleButton` and `useLiquidGlass` follow Reduce Transparency through
`useReduceTransparency`.

The app renders `ReduceMotionBridge` once, in its root layout, and hands `useReduceMotion()` to HeroUI
Native's provider:

```tsx
// src/app/_layout.tsx
import { ReduceMotionBridge, useReduceMotion } from "@byarcadia-app/ui";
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

### useReduceMotion

`useReduceMotion()` returns whether the system asks to reduce motion, and renders again when the
person changes the setting.

- Each mount reads `AccessibilityInfo.isReduceMotionEnabled()` and listens for
  `reduceMotionChanged`. A change heard while the read is in flight wins over its answer.
- A read that rejects keeps the last value and reaches the `onError` of the `UiProvider` above the
  hook as `"reduceMotion"`. Called above `UiProvider`, as in the root layout, or with no `onError`,
  the rejection is dropped, and the hook still follows `reduceMotionChanged`.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts from Reanimated's `useReducedMotion()`, the value at launch.
- Read it for motion the app runs outside Reanimated, and for HeroUI's config, as above. A
  Reanimated animation on the default `ReduceMotion.System` follows
  [`ReduceMotionBridge`](#reducemotionbridge) without it.

### useReduceTransparency

`useReduceTransparency()` returns whether iOS asks to reduce transparency, and renders again when
the person changes the setting. On Android it is always `false`: React Native answers the read with
`false` and never fires the event.

- Each mount reads `AccessibilityInfo.isReduceTransparencyEnabled()` and listens for
  `reduceTransparencyChanged`. A change heard while the read is in flight wins over its answer.
- A read that rejects keeps the last value and reaches the `onError` of the `UiProvider` above the
  hook as `"reduceTransparency"`. Called above `UiProvider`, or with no `onError`, the rejection is
  dropped, and the hook still follows `reduceTransparencyChanged`.
- The hook keeps the last value it read or heard for the session, and a mount starts from it. Before
  the first answer, a mount starts at `false`: a one-frame flash of the effect costs a person who
  wants it nothing.
- Gate a glass or blur effect on it. `isLiquidGlassAvailable()` from `expo-glass-effect` checks only
  that the components exist, so it may stay `true` while Reduce Transparency is on.

### ReduceMotionBridge

`<ReduceMotionBridge />` renders nothing on screen. `UiProviders` renders it; an app that renders
`UiProvider` alone renders it once, in the root layout.

Reanimated reads Reduce Motion once, at launch, so its animations on the default
`ReduceMotion.System` keep the launch value. While the setting differs from that value, the bridge
mounts Reanimated's `ReducedMotionConfig` with `ReduceMotion.Always` or `ReduceMotion.Never`. When
the setting returns to the launch value, the bridge unmounts it, and Reanimated's own value is the
right one again.

It mounts nothing while the setting holds its launch value: a mounted `ReducedMotionConfig` logs a
warning on every development launch.

<!-- /README.md#accessibility -->
