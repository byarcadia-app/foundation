---
name: byarcadia-app-device-location
description: "@byarcadia-app/device-location: the location permission and one bounded reading of the phone's position, on the app's own expo-location. Use when the app asks for the location permission, reads the permission or shows it in settings, takes the phone's position once, or tests that; or when it bumps @byarcadia-app/device-location to a version with breaking changes."
---

# @byarcadia-app/device-location

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/device-location`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app asks for the foreground location permission from a tap, and shows its state in settings.
- It takes one approximate position, such as to pick a city, and must not hang on a phone with no fix.

Call expo-location directly to watch the position over time, to ask for the background permission,
or to geocode an address: the Package reads one position in the foreground.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first: `package.json`, for `@byarcadia-app/device-location`, `expo-location` and
   `@byarcadia-app/error-reporting`, and `app.config.ts`, for the plugins.
2. Install with pnpm, as the Install section below shows. `expo-location` is a native module, so the
   development build needs a rebuild before it runs.
3. Add the `expo-location` config plugin with the text iOS shows in the permission dialog.
4. Create the Module once, with the app's `expo-location` and `onError: captureException`. With
   `@byarcadia-app/error-reporting`, add the Package's one operation, as [Errors](#errors) lists
   it, to the app's list of operations.
5. Call `requestLocationPermission()` only from a person's tap, never on mount. When the result is
   `denied`, the system shows no dialog again: send the person to Settings.
6. Show the state with `useLocationPermission()`, and take a position with
   `readPosition({ timeoutMs })`, handling `noPermission` and a rejection.
7. Run the app's type check, then the app on a device or the simulator.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/device-location
pnpm expo install expo-location
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `react`         | `^19.0.0` |
| `react-native`  | `>=0.88`  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-location, adds its config plugin with the text iOS shows when it asks for the
location, and passes the module in whole. The Package never imports expo-location: the SDK's peer
is all of `expo`, so its version follows the app's Expo SDK. The SDK is a native module, so the
development build needs a rebuild.

```ts
// app.config.ts
plugins: [
  [
    "expo-location",
    { locationWhenInUsePermission: "Your location shows the daylight where you are." },
  ],
],
```

```ts
// src/infra/device-location/index.ts
import { createDeviceLocation } from "@byarcadia-app/device-location";
import * as Location from "expo-location";

import { captureException } from "@/infra/error-reporting";

export const {
  readLocationPermission,
  requestLocationPermission,
  readPosition,
  useLocationPermission,
} = createDeviceLocation({
  location: Location,
  onError: captureException,
});
```

| field      | type                                       |                                                               |
| ---------- | ------------------------------------------ | ------------------------------------------------------------- |
| `location` | `LocationModule`                           | the app's module: `import * as Location from "expo-location"` |
| `onError`  | `(cause, { operation }) => void`, optional | called for a read nobody awaits; pass it in production        |

<!-- /README.md#setup -->

## Topic files

- [`references/permission.md`](references/permission.md): open it when the app asks for the location permission, reads it or shows it in settings.
- [`references/position.md`](references/position.md): open it when the app takes the phone's position.
- [`references/testing.md`](references/testing.md): open it when the app tests code that reads the permission or the position.

<!-- README.md#errors -->

## Errors

`onError(cause, { operation })` has the shape of `error-reporting`'s `captureException`, so an app
passes one straight to the other. It hears one operation:

| operation        | what failed                                                  |
| ---------------- | ------------------------------------------------------------ |
| `readPermission` | the read `useLocationPermission` makes on mount or on return |

- It hears each operation once, not at every return to the foreground a failing read repeats at.
- A promise the app holds, from `readLocationPermission`, `requestLocationPermission` or
  `readPosition`, rejects to the app and never reaches `onError`. The app reports or shows it.
- Without `onError` a failure of the hook's read is dropped. A throw from `onError` itself is
  rethrown on a later task.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/device-location/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/device-location@<version>`. While the Package
   is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
