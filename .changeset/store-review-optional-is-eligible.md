---
"@byarcadia-app/store-review": minor
---

`createStoreReview` takes `isEligible` as optional. Without it, the ask waits only on `daysOpened`, when the app passes it, and the 122 days between asks. An app whose only rule is the days opened can drop its always-true function:

```diff
 export const { askForStoreReviewIfDue, watchDaysOpened } = createStoreReview({
   // ...
-  isEligible: () => true,
   daysOpened: { count: 3, storage: daysOpenedStorage },
 });
```
