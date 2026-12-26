# @byarcadia-app/device-location

## 0.1.2

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.

## 0.1.1

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-device-location/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.
- 7db6026: The type declarations list the same exports in a new order. No API changes.

## 0.1.0

### Minor Changes

- 1a0fc08: First release. `createDeviceLocation({ location, onError })` takes the app's `expo-location` module and returns `readLocationPermission`, `requestLocationPermission`, `readPosition({ timeoutMs })` and `useLocationPermission`. `./testing` exports `createFakeLocation` and its permission responses.
