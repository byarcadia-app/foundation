---
"@byarcadia-app/store-review": minor
---

**Breaking:** `StoreReviewOperation` gains `"daysOpened"`, for a throw from `daysOpened.storage` (below). An app that types its own reporter over the operations, or maps each one, adds it:

```diff
- type Operation = "storeReview.isAvailable" | "storeReview.requestReview" | "storeReview.write" | "storeReview.asked";
+ type Operation = "storeReview.isAvailable" | "storeReview.requestReview" | "storeReview.write" | "storeReview.asked" | "storeReview.daysOpened";
```

`createStoreReview` takes `daysOpened: { count, storage }`, and asks only once the app was opened on `count` distinct days. `storage` is `{ read, write }` over a list of `YYYY-MM-DD` keys, in the shape of the last-ask `storage`; the list stops growing at `count`. The check runs before `isEligible`, beside the 122 days between asks. The returned object gains `watchDaysOpened()`, which counts today now and at every return to the foreground, and returns its unsubscribe; it records nothing without `daysOpened`. `DaysOpenedConfig` and `DaysOpenedStorage` are exported.
