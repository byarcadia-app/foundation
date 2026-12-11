# @byarcadia-app/device-location

The phone's location permission and one position reading for Expo apps, on the app's own
[expo-location](https://docs.expo.dev/versions/latest/sdk/location/). `createDeviceLocation` turns
the module into four calls: `readLocationPermission` says what the person allowed,
`requestLocationPermission` shows the system dialog from a tap, `readPosition` takes one
approximate reading within a time limit, and `useLocationPermission` keeps the permission in
state as Settings changes it.

## Install

```bash
pnpm add @byarcadia-app/device-location
pnpm expo install expo-location
```

## Peers

| peer dependency | version   |
| --------------- | --------- |
| `react`         | `^19.0.0` |
| `react-native`  | `>=0.88`  |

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

## useLocationPermission

`useLocationPermission()` returns `{ permission, refresh }`:

- `permission` is `null` until the first read answers, then a `LocationPermission`.
- The hook reads on mount and at every return to the foreground, so a change made in Settings
  reaches the screen.
- `refresh()` reads again, as after the app's own request, and resolves what it read. Only the
  latest read sets the state: an older read that answers late leaves it alone.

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

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-device-location/`, beside `CHANGELOG.md`. It covers the setup in an Expo
Router app, the errors, tests over the `./testing` fake, and the migration between versions, for the
version installed. Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Daylight Arc at
`c8cac39`:
`src/modules/device-location/`, its `index.ts`, `create-device-location.ts`,
`create-latest-read.ts`, `use-location-permission.ts`, `permission.ts`, `location-module.ts`,
`report-error.ts`, `fake-location.ts` and their tests. Daylight Arc installs the Package in place of
its copy.

## License

MIT
