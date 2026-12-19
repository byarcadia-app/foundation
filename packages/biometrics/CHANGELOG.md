# @byarcadia-app/biometrics

## 0.3.5

### Patch Changes

- 8980a15: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-biometrics/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.
- 7db6026: The type declarations list the same exports in a new order. No API changes.

## 0.3.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.3.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The cover example styles with Uniwind's `className` in place of `StyleSheet`, and the Face ID text names no journal.

## 0.3.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.3.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the calls live in `src/infra/biometrics/index.ts`, and the cover in the module that owns the lock, `src/modules/app-lock/`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.3.0

### Minor Changes

- 5b82050: **Breaking:** a throw from the app's `onError` no longer rejects `canAuthenticate()` or `authenticate()`: the call reads `false`, as for any SDK throw, and the error is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it. In a release build an uncaught error ends the app, so a throwing `onError` now crashes where it ran on.
- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

## 0.2.0

### Minor Changes

- 5e402ab: **Breaking:** `onError` takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of `{ call, cause }`. `operation` is `"canAuthenticate"` or `"authenticate"`, exported as `BiometricsOperation`, which replaces `BiometricsError`.

  ```diff
  - onError: ({ cause }) => captureException(cause, { operation: "biometrics" }),
  + onError: captureException,
  ```

### Patch Changes

- 8d6e782: `useBiometricAvailability` and `useBiometricLock` no longer absorb a throw from the app's own
  `onError`. Only a bug in the app's `onError` throws there, and it now surfaces as an unhandled
  rejection instead of reading as `false`. `useBiometricLock` can still prompt after it.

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
