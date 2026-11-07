---
"@byarcadia-app/payments": patch
---

The `./testing` fake's `PURCHASES_ERROR_CODE` holds `NETWORK_ERROR`,
`PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR` and `PURCHASE_NOT_ALLOWED_ERROR` beside
`PURCHASE_CANCELLED_ERROR` and `STORE_PROBLEM_ERROR`, each with the SDK's value. `purchasesError(code)`
gives each of the five the message and readable code the iOS SDK gives it, so an app's tests can
throw each failure a purchase or a restore reports. The agent skill carries the README's Testing
section.
