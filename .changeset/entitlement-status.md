---
"@byarcadia-app/payments": minor
---

`usePayments()` says in one field whether the person has bought. `entitlementStatus` is `"active"` or `"inactive"` once customer info has arrived, `"loading"` until then, and `"unknown"` when the start-up read failed or RevenueCat never started. Only `"inactive"` locks a feature: a person who paid and opens a fresh install offline gets `"unknown"`, where `isPro` alone reads as not bought. After a failed read, Restore or customer info that arrives later still answers. Nothing breaks: every present field stays, and `EntitlementStatus` is the type.

An app that joins the three fields by hand drops them for a `switch`:

```diff
- const { isPro, isCustomerInfoLoaded, customerInfoError, initError } = usePayments();
+ const { entitlementStatus } = usePayments();
```

"A gated feature" in `references/provider.md` of the Package skill shows what the screen draws for each value.
