# Offerings, the paywall and restore

Part of the `byarcadia-app-payments` skill. Read it to load offerings, to build a paywall, or to purchase and restore.

## Contents

- [useOfferings](#useofferings)
- [usePaywall](#usepaywall)
- [usePurchaseFlow](#usepurchaseflow)

## useOfferings

```tsx
const { isLoading, error, refetch, monthlyOffer, annualOffer, annualHasTrial } = useOfferings();
```

It loads once the provider is ready, from the offerings the provider's `offerings` prop names. Two
options: `refetchKey` (`string | number`) loads again when it changes, and `lateAfterMs` (`number`)
sets how long a load runs before `isLate` turns `true`.

| field                              | meaning                                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isLoading`                        | `true` from the first render until the first load settles, and during each later load; `false` at once when the provider failed to start                 |
| `isLate`                           | a load has run `lateAfterMs` without settling, such as a price that never comes offline; `refetch` counts again; `false` without the option              |
| `error`                            | the provider's `initError`, or else the last load's `OFFERINGS_FAILED`, which a load that succeeds clears                                                |
| `refetch`                          | loads again, such as from a retry button                                                                                                                 |
| `monthlyOffer`, `annualOffer`      | the `MONTHLY` and `ANNUAL` packages of the default offering                                                                                              |
| `lifetimeOffer`                    | the `LIFETIME` package of the default offering                                                                                                           |
| `rescueOffer`                      | the `ANNUAL` package of the rescue offering                                                                                                              |
| `rescueLifetimeOffer`              | the `LIFETIME` package of the rescue offering                                                                                                            |
| `monthlyHasTrial`                  | this person can still get the monthly plan's free trial                                                                                                  |
| `annualHasTrial`                   | this person can still get the annual plan's free trial                                                                                                   |
| `annualDiscountPercentage`         | how much the annual plan saves over a year of the monthly plan, floored; `undefined` when it saves nothing or a price is missing                         |
| `rescueOffsetDiscountPercentage`   | how much the rescue offer saves over the annual plan, floored; `undefined` when it saves nothing or a price is missing                                   |
| `rescueLifetimeDiscountPercentage` | how much `rescueLifetimeOffer` saves over `lifetimeOffer`, from each product's `price`, floored; `undefined` when it saves nothing or a price is missing |

A load that fails reaches `onError` as `"offerings"` and keeps the offers of the last load that
succeeded. A plan has a free trial when its product's introductory price is 0. On iOS the hook
then asks the store with `Purchases.checkTrialOrIntroductoryPriceEligibility`, and only an
`ELIGIBLE` answer counts: `INELIGIBLE`, `UNKNOWN`, no answer or a failed check mean no trial. A
failed check reaches `onError` as `"trialEligibility"`, and the offers still load. Elsewhere the
SDK cannot tell, so the free introductory price alone decides. The rescue offers and the Lifetime
unlocks have no trial flag, and the hook never asks the store about them.

## usePaywall

One hook drives both paywalls. `variant` picks the main paywall, with a monthly and an annual plan,
or the rescue paywall, which offers one discounted package: the annual plan or a Lifetime unlock.

```tsx
const { monthlyOffer, annualOffer, rescueOffer } = useOfferings();

const legalLinks = {
  termsUrl: "https://example.com/terms",
  privacyUrl: "https://example.com/privacy",
};

const { subscriptionType, isPurchasing, handleSubscriptionTypeChange, handlePurchasePackage } =
  usePaywall({ variant: "main", monthlyOffer, annualOffer, ...legalLinks });

const rescue = usePaywall({ variant: "rescue", rescueOffer, ...legalLinks });
```

What the paywall has to show, such as the amount billed and the trial's terms, is in the Paywall
section of the `byarcadia-app-design` skill.

| option                        | meaning                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `variant`                     | `"main"` or `"rescue"`                                                                                                  |
| `monthlyOffer`, `annualOffer` | `"main"`: the plans from `useOfferings`; a purchase resolves `"failed"` while the chosen plan has no offer              |
| `rescueOffer`                 | `"rescue"`: the package to sell, `rescueOffer` or `rescueLifetimeOffer`; a purchase resolves `"failed"` until it is set |
| `onClose`                     | the close button was pressed                                                                                            |
| `termsUrl`, `privacyUrl`      | required, as Apple wants both in the app; `handleTermsPress` and `handlePrivacyPress` open them with `Linking.openURL`  |

| field                                              | meaning                                                                                  |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `isPurchasing`                                     | a purchase or a restore runs, from this screen or another                                |
| `handlePurchasePackage`                            | buys the chosen plan, or the rescue package; resolves a `PurchaseOutcome`                |
| `handleRestorePurchases`                           | restores, with the source `"paywall"` or `"rescue_paywall"`; resolves a `RestoreOutcome` |
| `handleClosePress`                                 | calls `onClose`                                                                          |
| `handleTermsPress`, `handlePrivacyPress`           | open `termsUrl` and `privacyUrl`                                                         |
| `subscriptionType`, `handleSubscriptionTypeChange` | `"main"` only: the chosen plan, `"annual"` at first, and the call that picks             |

Each handler tracks its event before it acts, and every event carries `is_rescue_offer`. A purchase and a restore are `usePurchaseFlow`'s: the outcome and
the events are the ones it names, and the paywall adds no callback for them. A purchase with no offer
for the chosen plan resolves `"failed"` with no store call, event or `onError`. The rescue paywall
names its plan from the package's type: `"rescue"` for an `ANNUAL` package, `"rescue_lifetime"` for
a `LIFETIME` one.

## usePurchaseFlow

```tsx
const { purchase, restore, pending } = usePurchaseFlow<RestoreSource>("settings");

const outcome = await restore();
if (outcome === "nothingFound") {
  showNotice(t("restore.nothingFound"));
}
```

The one way to purchase or restore. `purchase(pack, plan)` takes a `PurchasesPackage` and the plan,
which feeds the purchase events: `"monthly"`, `"annual"` or `"lifetime"` from the default offering,
`"rescue"` or `"rescue_lifetime"` from the rescue offering. `restore()` takes nothing; the
`source` the hook got feeds the restore events. Both resolve a named outcome and never reject.
`pending` is `"purchase"`, `"restore"` or `null`.

| action     | outcome          | when                                                                 | event tracked after the start | `onError`                                                  |
| ---------- | ---------------- | -------------------------------------------------------------------- | ----------------------------- | ---------------------------------------------------------- |
| `purchase` | `"purchased"`    | the store completed it and the entitlement is active                 | `paywall_purchase_success`    | none                                                       |
| `purchase` | `"pending"`      | the store holds it for approval, such as Ask to Buy                  | `paywall_purchase_pending`    | none                                                       |
| `purchase` | `"cancelled"`    | the person cancelled                                                 | `paywall_purchase_cancelled`  | none                                                       |
| `purchase` | `"failed"`       | the store threw, or completed it with the entitlement still inactive | `paywall_purchase_failed`     | `"purchase"`: `PURCHASE_FAILED` or `PURCHASE_NOT_ENTITLED` |
| `restore`  | `"restored"`     | the entitlement comes back                                           | `restore_purchases_success`   | none                                                       |
| `restore`  | `"nothingFound"` | the store answered without the entitlement                           | `restore_failed`              | none                                                       |
| `restore`  | `"failed"`       | the store threw                                                      | `restore_failed`              | `"restore"`: `RESTORE_FAILED`                              |
| either     | `"busy"`         | another purchase or restore runs                                     | none                          | none                                                       |

An action runs in this order: `pending` is set, the start event (`paywall_purchase_package` or
`restore_purchases`) is tracked, the store is called, customer info is applied (the app's
`onCustomerInfoUpdated`), the outcome is named and a failure reaches `onError`, the outcome event is
tracked, `pending` clears, and the promise resolves.

A `"pending"` purchase has not granted the entitlement. With Ask to Buy a parent approves it later,
maybe on another device; the transaction then arrives through the SDK's listener, `isPro` turns
`true`, and the provider calls `onPurchaseApproved` once, after a restart too when the app
[stores the wait](provider.md#a-purchase-that-waits-for-approval). A purchase of that product, or a
restore that brings it, answers the person, and the callback is not called. An approval that arrives
while an action runs calls it once `pending` clears. The app shows the person a waiting state for
`"pending"`, never a failure.

One purchase or restore runs at a time under a `PaymentsProvider`, from any screen. A call while one
runs, even two taps in one frame or a restore from a second screen while the paywall purchases,
resolves `"busy"` at once: no store call, no event, no app callback and no `onError`. Show the
person nothing for `"busy"`; the action that runs shows its own state, and `pending` says so.

Each call names `RestoreSource`, the app's union of the sources it restores from, the one its
`onTrackEvent` handler is typed with ([Events](events.md#events)). TypeScript refuses a `source` outside it,
and any `source` in a call that names no union. `PurchaseOutcome` and `RestoreOutcome` are exported.
