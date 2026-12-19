# Haptics

Part of the `byarcadia-app-ui` skill. Read it to add a haptic on a tap or change the app's haptics switch.

## Haptics

`createHaptics(config)` turns the app's [expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
and its haptics switch into seven calls: three impacts, three notifications and the selection tick.
Each plays only while the switch is on. The app passes the result to `UiProvider`, and plays the
same haptics from its own taps.

The app's haptics switch is an entry of the one storage registry the app keeps in
`src/infra/storage/index.ts`, on by default. With `@byarcadia-app/storage`:

```ts
// src/infra/storage/index.ts
export const { getStored, setStored, useStored } = createStorage(mmkv, {
  hapticsEnabled: { key: "@my-app/haptics-enabled", schema: z.boolean(), default: true },
});
```

```ts
// src/infra/haptics/index.ts
import { createHaptics } from "@byarcadia-app/ui";
import * as Haptics from "expo-haptics";

import { captureException } from "@/infra/error-reporting";
import { getStored } from "@/infra/storage";

export const haptics = createHaptics({
  haptics: Haptics,
  isEnabled: () => getStored("hapticsEnabled"),
  onError: captureException,
});
```

A component plays one from the tap it answers:

```tsx
const save = () => {
  haptics.success();
  savePost();
};
```

The settings switch reads and writes the same entry through the app's own hook. It plays the tick
after the write, so turning haptics on is felt and turning them off is silent:

```tsx
export function HapticsSwitch() {
  const [isEnabled, setEnabled] = useStored("hapticsEnabled");
  const toggle = () => {
    setEnabled(!isEnabled);
    haptics.selection();
  };

  return <Switch value={isEnabled} onValueChange={toggle} />;
}
```

| `createHaptics` field | type                                       |                                                             |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------- |
| `haptics`             | `HapticsModule`                            | the app's module: `import * as Haptics from "expo-haptics"` |
| `isEnabled`           | `() => boolean`                            | reads the haptics switch from the app's storage             |
| `onError`             | `(cause, { operation }) => void`, optional | called with each haptic the SDK rejects                     |

| call          | plays                                                 |
| ------------- | ----------------------------------------------------- |
| `light()`     | `impactAsync(ImpactFeedbackStyle.Light)`              |
| `medium()`    | `impactAsync(ImpactFeedbackStyle.Medium)`             |
| `heavy()`     | `impactAsync(ImpactFeedbackStyle.Heavy)`              |
| `success()`   | `notificationAsync(NotificationFeedbackType.Success)` |
| `warning()`   | `notificationAsync(NotificationFeedbackType.Warning)` |
| `error()`     | `notificationAsync(NotificationFeedbackType.Error)`   |
| `selection()` | `selectionAsync()`                                    |

## Press haptics

`Button`, `IconButton`, `CapsuleButton` and a `ScrollHeader` title that takes a tap play a haptic on
each press. An app that plays its own haptic where the screen changes turns them all off once:

```tsx
<UiProviders {...props} hasPressHaptics={false} />
```

The app's own calls still play, and so does the tick of a `SwitchRow`, which comes with its change.

## Rules of the calls

- The Package keeps no key of its own. The switch's default lives in the app's storage, so the
  settings switch and every haptic read the same value.
- Each call reads `isEnabled()` first and plays nothing while it is `false`. A switch turned off
  silences the next call; nothing subscribes to it.
- A call returns at once, and never waits for the SDK. A rejection reaches `onError`, never the
  person.
- `ImpactFeedbackStyle.Soft`, `ImpactFeedbackStyle.Rigid` and `performAndroidHapticsAsync` have no
  call. The app calls expo-haptics for them, and reads its switch itself.
- expo-haptics rejects with `UnavailabilityError` on a build without its native module, and then
  every call does. Each one reaches `onError(cause, { operation })`, the shape of `error-reporting`'s
  `captureException`: `cause` is what expo-haptics rejected with, and `operation` the call whose
  haptic failed, such as `"ui.haptics.light"` (`HapticsOperation`). `onError: captureException` type-checks
  when the app's `Operation` union lists each call. Without `onError`, the Package drops the
  rejection.
- A throw from the app's own `isEnabled` reaches the caller of the haptic, which then plays nothing.
  A throw from `onError` is rethrown on a later task, where React Native's global handler, and
  Sentry with it, receives it; it is never an unhandled promise rejection.
