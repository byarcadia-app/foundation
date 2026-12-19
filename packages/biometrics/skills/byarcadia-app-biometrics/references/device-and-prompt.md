# The device check and the prompt

Part of the `byarcadia-app-biometrics` skill. Read it to create the app's calls, check the device or prompt before an action.

## createBiometrics

`createBiometrics(config)` returns a `Biometrics`:

| field                 | type                                       |                                                                                      |
| --------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `localAuthentication` | `LocalAuthenticationModule`                | the app's module: `import * as LocalAuthentication from "expo-local-authentication"` |
| `onError`             | `(cause, { operation }) => void`, optional | called with each SDK call that throws                                                |

- `LocalAuthenticationModule` holds only the three calls the Package makes: `hasHardwareAsync`,
  `isEnrolledAsync` and `authenticateAsync`. expo-local-authentication's module passes as it is.
- Create it once, at module scope, and export its calls: the hooks it returns are the app's hooks.

## Checking the device

| call                         | returns                                                        |
| ---------------------------- | -------------------------------------------------------------- |
| `canAuthenticate()`          | `Promise<boolean>`: the hardware **and** an enrolled biometric |
| `useBiometricAvailability()` | `boolean \| null`: `null` while the device answers             |

- A sensor with nothing enrolled can never pass the prompt, so it reads `false`.
- A throw from the SDK reads `false`, so the app hides its switch and leaves the content open, the
  safe way to be wrong. The throw reaches `onError` (see [Errors](../SKILL.md#errors)).
- `useBiometricAvailability` asks once, when it mounts. The answer arrives within milliseconds; a
  caller that treats `null` as "not yet" decides nothing on it.

## authenticate

`authenticate(promptMessage)` shows the system prompt with the app's text and resolves
`Promise<boolean>`:

- `true` only on a success. A cancel, a failed match, a lockout and a throw all resolve `false`;
  only the throw reaches `onError`.
- The device passcode stays a fallback (`disableDeviceFallback: false`), so a person whose face is
  not recognised is never locked out.
- `promptMessage` must not be empty: expo-local-authentication throws on an empty one, which
  resolves `false`.
