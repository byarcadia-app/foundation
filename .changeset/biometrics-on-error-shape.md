---
"@byarcadia-app/biometrics": minor
---

**Breaking:** `onError` takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of `{ call, cause }`. `operation` is `"canAuthenticate"` or `"authenticate"`, exported as `BiometricsOperation`, which replaces `BiometricsError`.

```diff
- onError: ({ cause }) => captureException(cause, { operation: "biometrics" }),
+ onError: captureException,
```
