---
name: byarcadia-app-device-location
description: "@byarcadia-app/device-location: the location permission and one bounded reading of the phone's position, on the app's own expo-location. Use when the app asks for the location permission, reads the permission or shows it in settings, takes the phone's position once, or tests that; or when it bumps @byarcadia-app/device-location to a version with breaking changes."
---

# @byarcadia-app/device-location

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/device-location`. Its README sections below are copied from that
version's README.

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

<!-- README.md#the-permission -->

## The permission

`readLocationPermission()` and `requestLocationPermission()` resolve a `LocationPermission`:

| value      | meaning                                                                            |
| ---------- | ---------------------------------------------------------------------------------- |
| `granted`  | the app may read the position                                                      |
| `notAsked` | the person was never asked, or an Allow Once has expired                           |
| `denied`   | the person refused, or Screen Time restricts it: the system reports both as denied |

- `readLocationPermission()` asks the system every time and caches nothing, since Settings can change
  the answer between two calls. It rejects when the system would not answer, and never calls
  `onError`: the caller holds the promise.
- `requestLocationPermission()` shows the system dialog, so call it only from a person's tap. When
  the permission is granted, or the system no longer asks, it shows no dialog and resolves the
  permission as it stands.

```tsx
const allow = async () => {
  if ((await requestLocationPermission()) === "denied") {
    Linking.openSettings();
  }
};
```

<!-- /README.md#the-permission -->

<!-- README.md#uselocationpermission -->

## useLocationPermission

`useLocationPermission()` returns `{ permission, refresh }`:

- `permission` is `null` until the first read answers, then a `LocationPermission`.
- The hook reads on mount and at every return to the foreground, so a change made in Settings
  reaches the screen.
- `refresh()` reads again, as after the app's own request, and resolves what it read. Only the
  latest read sets the state: an older read that answers late leaves it alone.

<!-- /README.md#uselocationpermission -->

<!-- README.md#readposition -->

## readPosition

`readPosition({ timeoutMs })` takes one approximate reading, and only with the permission. It
resolves a `PositionReading`:

| `status`       | holds                   | when                                                             |
| -------------- | ----------------------- | ---------------------------------------------------------------- |
| `read`         | `latitude`, `longitude` | the permission was granted before and after the reading          |
| `noPermission` |                         | the permission was missing before, during or right after reading |

- `timeoutMs` bounds all of it, the permission reads included. It rejects with an `Error` that says
  the reading timed out, so a reading with no fix never holds the next one back.
- It rejects with the SDK's own error when the phone has no position, or when the permission would
  not read after a failed reading.
- A reading refused because the permission just went is `noPermission`, not a failure.

<!-- /README.md#readposition -->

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

<!-- README.md#testing -->

## Testing

`@byarcadia-app/device-location/testing` gives a test the module `createDeviceLocation` takes.
`createFakeLocation(permission)` returns a fresh one on every call, so a screen renders on Node
without the native module and without `vi.mock`. It imports no test runner. The app swaps
`react-native` itself, as any React Native test on Node does. A test starts it from a permission
response, sets what the dialog and the reading answer, and passes it in:

```ts
import {
  createFakeLocation,
  GRANTED,
  NOT_ASKED,
  WARSAW,
} from "@byarcadia-app/device-location/testing";

it("reads the position once the person allows it", async () => {
  const location = createFakeLocation(NOT_ASKED);
  location.answer = GRANTED;
  const { requestLocationPermission, readPosition } = createDeviceLocation({ location });

  await requestLocationPermission();

  await expect(readPosition({ timeoutMs: 10_000 })).resolves.toEqual({ status: "read", ...WARSAW });
});
```

| export                                                                   | holds                                                                        |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `GRANTED`, `NOT_ASKED`, `DENIED`                                         | permission responses; `ALLOW_ONCE_EXPIRED` and `RESTRICTED` name two of them |
| `WARSAW`                                                                 | the position the fake reads                                                  |
| `createFakeLocation(permission)`                                         | the module                                                                   |
| `fake.permission`, `fake.answer`, `fake.position`, `fake.readPermission` | what a read, the dialog and a reading answer: set them                       |
| `fake.requests`                                                          | how many times the dialog showed                                             |

<!-- /README.md#testing -->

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
