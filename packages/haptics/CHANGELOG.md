# @byarcadia-app/haptics

## 0.1.0

### Minor Changes

- c777daf: First release. `createHaptics(config)` takes the app's expo-haptics module, `isEnabled`, a read of
  the haptics switch in the app's storage, and an optional `onError`. It returns `light`, `medium`,
  `heavy`, `success`, `warning`, `error` and `selection`. Each reads the switch at the call and plays
  only while it is on. A haptic the SDK rejects reaches `onError` as a `HapticsError`, never the
  person. The Package ships an agent skill for Consumer Apps.
