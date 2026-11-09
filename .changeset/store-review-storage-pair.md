---
"@byarcadia-app/store-review": minor
---

**Breaking:** `createStoreReview` takes the time of the last ask as one `storage: { read, write }` pair, in place of `getLastAskedAt` and `setLastAskedAt`. `StoreReviewStorage` types it.

```diff
- getLastAskedAt: () => getStored("storeReviewAskedAt"),
- setLastAskedAt: (at) => setStored("storeReviewAskedAt", at),
+ storage: {
+   read: () => getStored("storeReviewAskedAt"),
+   write: (at) => setStored("storeReviewAskedAt", at),
+ },
```
