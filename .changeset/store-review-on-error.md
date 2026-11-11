---
"@byarcadia-app/store-review": minor
---

`createStoreReview` takes an optional `onError(cause, { operation })`, with `StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked"`. A rejection from `isAvailableAsync` or `requestReview` reaches it, and is dropped without it: nothing showed, so the next call asks. A throw from `storage.write` or `onAsked` reaches it too, and is rethrown on a later task without it.

**Breaking:** an ask is spent once `requestReview` returns, whatever the app's storage does. Before, a `storage.write` that threw left the ask unspent and the next call asked again. Now the Package keeps the time of the ask for the life of the factory, `onAsked` still runs, and the throw is reported as `"write"`, or rethrown on a later task when the app passes no `onError`.
