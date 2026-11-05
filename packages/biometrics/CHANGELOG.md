# @byarcadia-app/biometrics

## 0.1.0

### Minor Changes

- c347ba3: First release. `createBiometrics(config)` takes the app's expo-local-authentication module and an
  optional `onError`. It returns `canAuthenticate()` and `useBiometricAvailability()`, which say
  whether the device has the hardware and an enrolled biometric; `authenticate(promptMessage)`, which
  shows the system prompt, with the device passcode as a fallback, and resolves `true` only on a
  success; and `useBiometricLock({ promptMessage, isEnabled })`, which covers the app's content from
  the first render while the app's switch reads on, covers it again on each move to the background,
  and prompts on the return. An SDK call that throws reads as `false` and reaches `onError`, never the
  person. The Package ships an agent skill for Consumer Apps.
