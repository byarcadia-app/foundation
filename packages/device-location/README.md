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

## Exports

| export                 | what it does                         | docs                                                                                     |
| ---------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| `createDeviceLocation` | Turns expo-location into four calls. | [The location permission](skills/byarcadia-app-device-location/references/permission.md) |
| `createFakeLocation`   | Fakes expo-location in a test.       | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `GRANTED`              | A granted permission response.       | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `NOT_ASKED`            | A never-asked permission response.   | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `DENIED`               | A denied permission response.        | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `ALLOW_ONCE_EXPIRED`   | An expired Allow Once response.      | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `RESTRICTED`           | A Screen Time restricted response.   | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |
| `WARSAW`               | The position the fake reads.         | [Testing](skills/byarcadia-app-device-location/references/testing.md)                    |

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

`@byarcadia-app/device-location/testing` gives a test a fake of expo-location, so a screen renders
on Node without the native module. [Testing](skills/byarcadia-app-device-location/references/testing.md) shows it.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-device-location/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export, the errors, tests over the `./testing` fake, and the migration between versions, for the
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
