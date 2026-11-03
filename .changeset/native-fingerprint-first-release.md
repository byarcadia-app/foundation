---
"@byarcadia-app/native-fingerprint": minor
---

First release. A `native-fingerprint` command for an Expo app whose `runtimeVersion` policy is
`appVersion`: it fails when the native surface changed under the `version` that
`native-fingerprint.json` records, and names each package and app config key that moved.
`--write` records it, and `--write --force` records it under the same `version`. It loads the app's
own `expo/fingerprint` and `expo/config`, on Expo SDK 57 or later, and fingerprints the platforms of
the app config's `platforms`.
