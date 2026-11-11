---
"@byarcadia-app/payments": minor
---

A purchase and a restore read as what the store answered, whatever the app's callbacks do. The Package writes its state from the store's answer, then calls the app: an `onCustomerInfoUpdated` that throws no longer turns a paid purchase into `paywall_purchase_failed`, or a restore that found the purchase into `false`. This holds for a purchase, a restore, the start-up read and the SDK's customer-info listener.

A throw from one of your callbacks reaches `onError` under the callback's name without `on`: `PaymentsOperation` gains `"customerInfoUpdated"`, `"trackEvent"`, `"purchaseSuccess"`, `"purchaseFailed"`, `"restoreSuccess"` and `"restoreFailed"`. A throw from `onError` itself is rethrown on a later task. `useOfferings`, `useRestore` and `usePaywall` used outside `PaymentsProvider` now name themselves in their error.
