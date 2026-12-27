---
"@byarcadia-app/store-review": minor
---

**Breaking:** the asks come early in a person's use of the app: the second 3 days after the first, the third 7 days later, then every 30 days, in place of 122 days apart. Each ask waits for `daysOpened.count` new days opened since the last one, so with a count of 2 the earliest asks fall on day 2, 5 and 12. iOS still shows at most three prompts in 365 days.

- `daysOpened` is required. Add its storage entry and call `watchDaysOpened()` once in the root layout, as the README's Setup shows. `askForStoreReviewIfDue()` counts the day of the call too.
- `storage` holds the last ask as `{ at, count }`, exported as `StoreReviewAsk`, in place of its time. Give it a storage key of its own: the old key holds a number. A person asked before the update may be asked once more.

```diff
- storeReviewAskedAt: {
-   key: "@my-app/store-review-asked-at",
-   schema: z.number().nullable(),
-   default: null,
- },
+ lastStoreReviewAsk: {
+   key: "@my-app/last-store-review-ask",
+   schema: z.object({ at: z.number(), count: z.int().min(1) }).nullable(),
+   default: null,
+ },
```

```diff
  createStoreReview({
    // ...
-   storage: {
-     read: () => getStored("storeReviewAskedAt"),
-     write: (at) => {
-       setStored("storeReviewAskedAt", at);
-     },
-   },
+   daysOpened: {
+     count: 2,
+     storage: {
+       read: () => getStored("daysOpened"),
+       write: (days) => {
+         setStored("daysOpened", [...days]);
+       },
+     },
+   },
+   storage: {
+     read: () => getStored("lastStoreReviewAsk"),
+     write: (ask) => {
+       setStored("lastStoreReviewAsk", ask);
+     },
+   },
  });
```

The Package skill holds the rules for the moment to ask at, with their sources.
