---
"@byarcadia-app/store-review": minor
---

**Breaking:** `StoreReviewOperation` gains `"isEligible"`, for a throw from `isEligible` right before the prompt, and `"failureDay"`, for a throw from `failureDayStorage` (both below). An app that types its own reporter over the operations, or maps each one, adds them:

```diff
- type Operation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened";
+ type Operation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened" | "isEligible" | "failureDay";
```

No ask opens on a day something failed: `createStoreReview` also returns `noteFailure()`, which records the device's local day, and the next day may ask. Pass `failureDayStorage`, a `{ read, write }` over a `YYYY-MM-DD` key or `null`, and a relaunch on the same day still does not ask; without it the day lives in memory. `FailureDayStorage` is exported.

Right before the prompt opens, the Package checks the failure day and `isEligible` again, so what starts within the second's delay no longer meets the prompt. A "no" there spends no ask, writes nothing and skips `onAsked`, and the next good moment asks. An app that calls its own rule inside `isAvailableAsync` for this can drop that call.
