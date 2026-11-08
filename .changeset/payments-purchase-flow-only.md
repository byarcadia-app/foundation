---
"@byarcadia-app/payments": minor
---

**Breaking:** the Package covers the purchase flow an app runs, and nothing more. One `usePaywall`
drives both paywalls through `variant`, the strings and the `errors` factory are gone, and
`usePayments()` returns only the entitlement and the two store actions.

```diff
- const main = usePaywall({ monthlyOffer, annualOffer });
- const rescue = useRescuePaywall({ rescueOffer });
+ const main = usePaywall({ variant: "main", monthlyOffer, annualOffer });
+ const rescue = usePaywall({ variant: "rescue", rescueOffer });
```

- `useRescuePaywall` is removed; use `usePaywall` with `variant: "rescue"`. The rescue variant returns
  no `subscriptionType` and no `handleSubscriptionTypeChange`, and its `onPurchaseSuccess` takes no
  argument, as before.
- The provider's `translations` prop, `usePayments().translations` and the `PaymentsTranslations`
  type are removed. Show the app's own copy in `onPurchaseFailed` and `onRestoreFailed`.
- The `errors` factory is no longer exported. `PaymentsError` and `PaymentsErrorCode` stay.
- `usePayments()` no longer returns `onTrackEvent`, `onError` or `offeringsConfig`.
- `./testing` no longer exports `LOG_LEVEL`, and its `PURCHASES_ERROR_CODE` no longer holds
  `PURCHASE_NOT_ALLOWED_ERROR`. `purchasesError(code)` gives a generic message and readable code.
- `packages/payments/docs/` is folded into the README, which now holds the store setup, the
  provider's start-up and each hook's options and fields.
