---
"@byarcadia-app/store-review": minor
---

`createStoreReview` takes an optional `onError(cause, { operation })`, with `StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked"`. A rejection from `isAvailableAsync` or `requestReview` reaches it, and is dropped without it: nothing showed, so the next call asks. A throw from `storage.write` or `onAsked` reaches it too, and is rethrown on a later task without it.

**Breaking:** an ask is spent once `requestReview` returns, whatever the app's storage does. A `storage.write` that throws no longer leaves the ask unspent. The Package keeps the time of the ask for the life of the factory, still calls `onAsked`, and reports the throw as `"write"`, or rethrows it on a later task when the app passes no `onError`. In a release build that rethrow ends the app, so pass `onError`:

```diff
 export const { askForStoreReviewIfDue } = createStoreReview({
   // ...
+  onError: (cause, { operation }) => {
+    captureException(cause, { operation });
+  },
 });
```

A throwing `storage.write` used to ask again at the next call; it now asks again 122 days after the ask.
