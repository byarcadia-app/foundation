---
"@byarcadia-app/ui": minor
---

**Breaking:** `createHaptics` takes `onError` as `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of `{ feedback, cause }`. `operation` is the call whose haptic failed, such as `"light"`, exported as `HapticsOperation`, which replaces `HapticsError`.

```diff
- onError: ({ cause }) => captureException(cause, { operation: "haptics" }),
+ onError: captureException,
```
