---
"@byarcadia-app/payments": minor
---

**Breaking:** `callbacks.onError` takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of a `PaymentsError`. `operation` is `"init"`, `"customerInfo"`, `"purchase"`, `"offerings"`, `"trialEligibility"` or `"restore"`, exported as `PaymentsOperation`. `PaymentsError` and `PaymentsErrorCode` stay for the state `usePayments()` and `useOfferings()` hold.

```diff
- callbacks={{ onError: (error) => report(error.code, error.cause) }}
+ callbacks={{ onError: captureException }}
```
