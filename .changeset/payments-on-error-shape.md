---
"@byarcadia-app/payments": minor
---

**Breaking:** `callbacks.onError` takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of a `PaymentsError`. `operation` is `"init"`, `"customerInfo"`, `"purchase"`, `"offerings"`, `"trialEligibility"` or `"restore"`, exported as `PaymentsOperation`. `PaymentsError` and `PaymentsErrorCode` stay for the state `usePayments()` and `useOfferings()` hold. The `package` a failed purchase tried to buy no longer reaches `onError`; `purchasePackage(pack)` has it at the call site.

```diff
- callbacks={{ onError: (error) => report(error.code, error.cause) }}
+ callbacks={{ onError: captureException }}
```
