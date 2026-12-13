# Events

Part of the `byarcadia-app-payments` skill. Read it to send the Package's events to the app's analytics.

<!-- README.md#events -->

## Events

`onTrackEvent` receives each event with its params, as `PaymentsEventMap` types them. A handler
written as `(name, params)` sees `params` narrow with `name`.

| event                               | params                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `paywall_subscription_type_changed` | `{ type: "monthly" \| "annual" }`                                            |
| `paywall_purchase_package`          | `{ type, is_rescue_offer }`: the plan `usePurchaseFlow` names                |
| `paywall_purchase_success`          | as `paywall_purchase_package`                                                |
| `paywall_purchase_pending`          | as `paywall_purchase_package`                                                |
| `paywall_purchase_cancelled`        | as `paywall_purchase_package`                                                |
| `paywall_purchase_failed`           | as `paywall_purchase_package`                                                |
| `paywall_close_button_pressed`      | `{ is_rescue_offer }`                                                        |
| `paywall_terms_pressed`             | `{ is_rescue_offer }`                                                        |
| `paywall_privacy_pressed`           | `{ is_rescue_offer }`                                                        |
| `restore_purchases`                 | `{ source }`: `"paywall"`, `"rescue_paywall"` or a source of the app's union |
| `restore_purchases_success`         | `{ source }`                                                                 |
| `restore_failed`                    | `{ source }`; the store found nothing or failed                              |

A purchase event's `type` is `"monthly"`, `"annual"` or `"lifetime"` with `is_rescue_offer: false`,
or `"rescue"`, the rescue offering's annual plan, or `"rescue_lifetime"` with `is_rescue_offer: true`.
Each param is a literal from a closed list or a boolean, and every call of an event carries all of
its params, so a registry that declares them takes each event as it arrives. The app names the
sources it gives `usePurchaseFlow` once, as a union, and types its handler with it:

```ts
type RestoreSource = "settings";

export function trackPayments(...[name, params]: PaymentsEvent<RestoreSource>): void {
  switch (name) {
    case "restore_purchases":
      track(name, params);
      break;
    // one case for each other event of PaymentsEventMap
  }
}
```

`PaymentsProvider` takes the union from the handler, `callbacks={{ onTrackEvent: trackPayments }}`.
An inline handler names it on the provider: `<PaymentsProvider<RestoreSource> …>`.

<!-- /README.md#events -->
