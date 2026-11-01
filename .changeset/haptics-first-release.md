---
"@byarcadia-app/haptics": minor
---

First release. `createHaptics(config)` takes the app's expo-haptics module and `isEnabled`, a read
of the haptics switch in the app's storage. It returns `light`, `medium`, `heavy`, `success`,
`warning`, `error` and `selection`. Each reads the switch at the call, plays only while it is on,
and drops a rejection from the SDK. The Package ships an agent skill for Consumer Apps.
