---
"@byarcadia-app/payments": minor
---

**Breaking:** `PurchaseOutcome` gains `"pending"`: a purchase the store holds for approval, such as Ask to Buy, resolves `"pending"` in place of `"failed"`, tracks `paywall_purchase_pending` and reaches `onError` no more. A `switch` over `PurchaseOutcome` adds its case.

```diff
  switch (await purchase(lifetimeOffer, "lifetime")) {
    case "purchased":
      return close();
+   case "pending":
+     return showWaitingForApproval();
    case "failed":
      return showFailure();
```

`callbacks.onPurchaseApproved` is called once, when customer info grants the entitlement while a purchase that resolved `"pending"` waits; a throw from it reaches `onError` as `"purchaseApproved"`. `shouldReportPaymentsError(cause, { operation, isConfigured })` holds the README's report policy, so an app passes its `onError` through it. `useOfferings({ lateAfterMs })` turns `isLate` true once a load has run that long, and a refetch counts again. The testing `PURCHASES_ERROR_CODE` adds `PAYMENT_PENDING_ERROR` and `OFFLINE_CONNECTION_ERROR`.
