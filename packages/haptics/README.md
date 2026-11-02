# @byarcadia-app/haptics

Haptic feedback for Expo apps, on the app's own
[expo-haptics](https://docs.expo.dev/versions/latest/sdk/haptics/) and behind its own haptics
switch. `createHaptics` turns the module and the switch into seven calls: three impacts, three
notifications and the selection tick. Each plays only while the switch is on.

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`src/utils/haptics.ts`, `src/shared-hooks/use-haptics.ts`, and the order of the write and the tick
in `src/modules/settings/components/haptics-switch.tsx`. Grateful Me keeps its own copy.

## Setup

The app installs expo-haptics and passes the module in. The Package never imports expo-haptics: the
SDK's peer is all of `expo`, so its version follows the app's Expo SDK. The app's haptics switch is
an entry of its own storage, on by default. With `@byarcadia-app/storage`:

```bash
pnpm add @byarcadia-app/haptics
pnpm expo install expo-haptics
```

```ts
// src/utils/storage.ts
export const { getStored, useStored } = createStorage(mmkv, {
  hapticsEnabled: { key: "@my-app/haptics-enabled", schema: z.boolean(), default: true },
});
```

```ts
// src/utils/haptics.ts
import { createHaptics } from "@byarcadia-app/haptics";
import * as Haptics from "expo-haptics";

import { captureException } from "./error-reporter";
import { getStored } from "./storage";

export const haptics = createHaptics({
  haptics: Haptics,
  isEnabled: () => getStored("hapticsEnabled"),
  onError: ({ cause }) => {
    captureException(cause, { operation: "haptics" });
  },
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

The Package has no peer dependency.

The Package ships ESM with type declarations. An app with a release-age gate lists
`@byarcadia-app/*` under `minimumReleaseAgeExclude` in its `pnpm-workspace.yaml`: one owner
publishes every byArcadia Package, and a fix to one releases the Packages that depend on it the same
day.

## createHaptics

`createHaptics(config)` returns a `Haptics`:

| field       | type                                      |                                                             |
| ----------- | ----------------------------------------- | ----------------------------------------------------------- |
| `haptics`   | `HapticsModule`                           | the app's module: `import * as Haptics from "expo-haptics"` |
| `isEnabled` | `() => boolean`                           | reads the haptics switch from the app's storage             |
| `onError`   | `(error: HapticsError) => void`, optional | called with each haptic the SDK rejects                     |

- The Package keeps no key of its own. The switch's default lives in the app's storage, so the
  settings switch and every haptic read the same value.
- `HapticsModule` holds only what the Package calls and reads, and takes its enums from the module
  passed in. A module whose `impactAsync` does not take its own `ImpactFeedbackStyle` fails the type
  check.

## Playing

| call          | plays                                                 |
| ------------- | ----------------------------------------------------- |
| `light()`     | `impactAsync(ImpactFeedbackStyle.Light)`              |
| `medium()`    | `impactAsync(ImpactFeedbackStyle.Medium)`             |
| `heavy()`     | `impactAsync(ImpactFeedbackStyle.Heavy)`              |
| `success()`   | `notificationAsync(NotificationFeedbackType.Success)` |
| `warning()`   | `notificationAsync(NotificationFeedbackType.Warning)` |
| `error()`     | `notificationAsync(NotificationFeedbackType.Error)`   |
| `selection()` | `selectionAsync()`                                    |

- Each call reads `isEnabled()` first and plays nothing while it is `false`. A switch turned off
  silences the next call; nothing subscribes to it.
- A call returns at once, and never waits for the SDK. A rejection reaches `onError` (see
  [Errors](#errors)), never the person.
- `ImpactFeedbackStyle.Soft`, `ImpactFeedbackStyle.Rigid` and `performAndroidHapticsAsync` have no
  call. The app calls expo-haptics for them, and reads its switch itself.

## Errors

The Package shows nothing: a haptic that fails has nothing to tell the person. It hands each
haptic expo-haptics rejects to `onError` as a `HapticsError`, and the app reports it:

| field      | type            |                                                 |
| ---------- | --------------- | ----------------------------------------------- |
| `feedback` | `keyof Haptics` | the call whose haptic failed, such as `"light"` |
| `cause`    | `unknown`       | what expo-haptics rejected with                 |

- expo-haptics rejects with `UnavailabilityError` on a build without its native module, and then
  every call does. Each one reaches `onError`.
- Without `onError`, the Package drops the rejection.
- A throw from the app's own `isEnabled` reaches the caller of the haptic, which then plays nothing.
  A throw from `onError` reaches the app as an unhandled promise rejection.

## Testing

The Package ships no `./testing` entry: it reaches the SDK only through the module the app passes
in. In the app's tests, pass a fake in its place that holds what this table lists:

| member                     | the Package reads or passes                                                 |
| -------------------------- | --------------------------------------------------------------------------- |
| `ImpactFeedbackStyle`      | reads `Light`, `Medium` and `Heavy`: `"light"`, `"medium"`, `"heavy"`       |
| `NotificationFeedbackType` | reads `Success`, `Warning` and `Error`: `"success"`, `"warning"`, `"error"` |
| `impactAsync`              | one of the three impact styles                                              |
| `notificationAsync`        | one of the three notification types                                         |
| `selectionAsync`           | nothing                                                                     |

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-haptics/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
the settings switch and the migration between versions, for the version installed. Link it into
the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
