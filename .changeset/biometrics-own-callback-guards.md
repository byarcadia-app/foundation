---
"@byarcadia-app/biometrics": patch
---

`useBiometricAvailability` and `useBiometricLock` no longer absorb a throw from the app's own
`onError`. Only a bug in the app's `onError` throws there, and it now surfaces as an unhandled
rejection instead of reading as `false`. `useBiometricLock` can still prompt after it.
