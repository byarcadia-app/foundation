---
"@byarcadia-app/biometrics": minor
---

First release. `canAuthenticate()` and `useBiometricAvailability()` say whether the device has the
hardware and an enrolled biometric. `authenticate(promptMessage)` shows the system prompt, with the
device passcode as a fallback, and resolves `true` only on a success. `useBiometricLock({
promptMessage, isEnabled })` covers the app's content from the first render while the app's switch
reads on, covers it again on each move to the background, and prompts on the return. The SDK peer
is `expo-local-authentication`, and `./testing` fakes it for the app's tests. The Package ships an
agent skill for Consumer Apps.
