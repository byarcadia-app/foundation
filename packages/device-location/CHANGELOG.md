# @byarcadia-app/device-location

## 0.1.0

### Minor Changes

- 1a0fc08: First release. `createDeviceLocation({ location, onError })` takes the app's `expo-location` module and returns `readLocationPermission`, `requestLocationPermission`, `readPosition({ timeoutMs })` and `useLocationPermission`. `./testing` exports `createFakeLocation` and its permission responses.
