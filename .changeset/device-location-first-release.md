---
"@byarcadia-app/device-location": minor
---

First release. `createDeviceLocation({ location, onError })` takes the app's `expo-location` module and returns `readLocationPermission`, `requestLocationPermission`, `readPosition({ timeoutMs })` and `useLocationPermission`. `./testing` exports `createFakeLocation` and its permission responses.
