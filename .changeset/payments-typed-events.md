---
"@byarcadia-app/payments": minor
---

**Breaking:** `onTrackEvent` takes the events `PaymentsEventMap` types, and every event carries
params. A restore tracks `restore_*` events with its `source` in place of `paywall_restore_*`.
`paywall_purchase_failed` names its plan as the other purchase events do, and the legal links say
which paywall. A handler typed `(name: string, params?: PaymentsEventParams) => void` still fits;
an app's dashboards move to the new names.

```diff
- paywall_restore_purchases
- paywall_restore_purchases_success
- paywall_restore_failed
+ restore_purchases            { source: "paywall" | "rescue_paywall" | <useRestore's source> }
+ restore_purchases_success    { source }
+ restore_failed               { source }

- paywall_purchase_failed
+ paywall_purchase_failed      { type, is_rescue_offer: false } | { is_rescue_offer: true }
- paywall_terms_pressed
+ paywall_terms_pressed        { is_rescue_offer }
- paywall_privacy_pressed
+ paywall_privacy_pressed      { is_rescue_offer }
```
