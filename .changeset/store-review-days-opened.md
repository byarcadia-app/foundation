---
"@byarcadia-app/store-review": minor
---

`createStoreReview` takes `daysOpened: { count, storage }`, and asks only once the app was opened on `count` distinct days. `storage` is `{ read, write }` over a list of `YYYY-MM-DD` keys, in the shape of the last-ask `storage`; the list stops growing at `count`. The check runs before `isEligible`, beside the 122 days between asks. The returned object gains `watchDaysOpened()`, which counts today now and at every return to the foreground, and returns its unsubscribe; it records nothing without `daysOpened`. `StoreReviewOperation` gains `"daysOpened"` for a throw from `daysOpened.storage`: an app that maps each operation, as `error-reporting`'s list does, adds it. `DaysOpenedConfig` and `DaysOpenedStorage` are exported.
