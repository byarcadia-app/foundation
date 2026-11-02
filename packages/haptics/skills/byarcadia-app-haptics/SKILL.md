---
name: byarcadia-app-haptics
description: Set up, use and upgrade @byarcadia-app/haptics, haptic feedback behind the app's own switch for a byArcadia Expo Router app. The app passes its expo-haptics module in and keeps the switch in its storage; the Package returns light, medium, heavy, success, warning, error and selection, each played only while the switch is on. Use when the app plays a haptic on a tap, adds a haptics switch to settings, or bumps @byarcadia-app/haptics to a version with breaking changes.
---

# @byarcadia-app/haptics

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/haptics`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app plays a haptic on a tap, a saved entry, a warning or a changed selection, and a person
  can turn haptics off in its settings.
- Code outside React plays one too, such as a callback a worklet hands back to the JS thread.

Call expo-haptics directly for `ImpactFeedbackStyle.Soft`, `ImpactFeedbackStyle.Rigid` and
`performAndroidHapticsAsync`, which the Package has no call for. Read the switch first, as the
Package does.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/haptics`, `@byarcadia-app/storage`,
     `@byarcadia-app/error-reporting` and `expo-haptics`;
   - the app's storage registry, its error reporter, and every place that imports `expo-haptics`
     today.
2. Install with pnpm, as the Setup section below shows. `expo-haptics` is a native module, so the
   development build needs a rebuild before it runs.
3. Add the haptics switch to the app's storage: a boolean, `true` by default.
4. Create the app's `haptics` once, in `src/utils/haptics.ts`, with `import * as Haptics from
   "expo-haptics"`, a read of the switch, and an `onError` that reports through the app's error
   reporter. With `@byarcadia-app/error-reporting`, add the operation it reports under to the
   app's list of operations.
5. Replace each direct `Haptics.impactAsync`, `notificationAsync` and `selectionAsync` call with the
   matching call of the app's `haptics`, so every haptic follows the switch.
6. Add the settings switch: it writes the entry, then plays `selection()`.
7. Run the app's type check, then the app.

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#createhaptics -->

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

<!-- /README.md#createhaptics -->

<!-- README.md#playing -->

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

<!-- /README.md#playing -->

<!-- README.md#errors -->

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

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/haptics/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/haptics@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
