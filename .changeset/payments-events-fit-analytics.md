---
"@byarcadia-app/payments": minor
---

**Breaking:** each event fits an analytics registry as it arrives. The rescue paywall's purchase
events carry `type: "rescue"`, as the main paywall's carry the plan. A restore event's `source` is
`"paywall"`, `"rescue_paywall"` or a source of the app's own union, which `useRestore`,
`PaymentsEvent`, `PaymentsEventMap`, `PaymentsConfig` and `PaymentsProvider` take as a type
parameter. A `useRestore` call names it, or TypeScript refuses its `source`. With
`@byarcadia-app/analytics`, the registry's `type` lists `"rescue"`, its `source` lists the paywalls'
two and the app's, and the handler passes each event to `track` with no guard.

```diff
- paywall_purchase_package      { is_rescue_offer: true }
+ paywall_purchase_package      { type: "rescue", is_rescue_offer: true }

+ type RestoreSource = "settings";
- useRestore({ source: "settings" });
+ useRestore<RestoreSource>({ source: "settings" });

- function trackPayments(...[name, params]: PaymentsEvent): void {
+ function trackPayments(...[name, params]: PaymentsEvent<RestoreSource>): void {
```
