---
"@byarcadia-app/payments": minor
---

**Breaking:** the Package sells a Lifetime unlock, and the purchase events name it. `usePurchaseFlow().purchase` takes the plans `"lifetime"` and `"rescue_lifetime"`, and `PaymentsEventMap` widens the params of `paywall_purchase_package`, `paywall_purchase_success`, `paywall_purchase_cancelled` and `paywall_purchase_failed` with `{ type: "lifetime"; is_rescue_offer: false }` and `{ type: "rescue_lifetime"; is_rescue_offer: true }`. An app with an `@byarcadia-app/analytics` allowlist adds both values to the `oneOf` of each purchase event's `type`, or the allowlist drops their events:

```diff
  paywall_purchase_success: {
-   type: { kind: "oneOf", values: ["monthly", "annual", "rescue"] },
+   type: { kind: "oneOf", values: ["monthly", "annual", "lifetime", "rescue", "rescue_lifetime"] },
    is_rescue_offer: { kind: "boolean" },
  },
```

`"rescue"` keeps meaning the rescue offering's annual plan, and `paywall_subscription_type_changed` keeps `"monthly" | "annual"`, so existing dashboards hold. `PaymentsPurchases.PACKAGE_TYPE` reads `LIFETIME` too: a test double written by hand adds it, and `createFakePurchases()` has it.

- `useOfferings` returns `lifetimeOffer` and `rescueLifetimeOffer`, the `LIFETIME` packages of the default and the rescue offering, and `rescueLifetimeDiscountPercentage`, how much the second saves over the first by `product.price`. `rescueOffer` stays the rescue offering's annual package. The store is never asked about the trial of a Lifetime unlock.
- `usePaywall({ variant: "rescue" })` takes either rescue package as `rescueOffer`, and tracks `"rescue"` or `"rescue_lifetime"` by its package type. `usePaywall({ variant: "main" })` keeps its monthly and annual switch: a paywall with a Lifetime card beside them buys it through `usePurchaseFlow`.
- `usePayments().isLifetime` is `true` while the entitlement has no end date, and `false` under `devOverride`. `expirationDate` is `null` with `isPro` `true` for a lifetime buyer.
- `./testing` exports `lifetimePackage()`, `rescueLifetimePackage()` and `lifetimeEntitlement`, and its `PACKAGE_TYPE` holds `LIFETIME`. `standardOfferings({ lifetime, rescueLifetime })` adds the Lifetime packages it is given, and `customerInfo()` lists an entitlement with no end date as a purchase that is no subscription.
- The README's A Lifetime unlock section sets one up in App Store Connect and RevenueCat, and sells it on either paywall. A subscriber who buys one keeps paying for the subscription, so the app offers it to a person without Pro.
