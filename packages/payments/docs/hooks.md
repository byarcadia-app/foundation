# Hooks

Every hook reads the nearest [`PaymentsProvider`](provider.md), and throws
`usePayments must be used within a PaymentsProvider` outside one. The events each hook tracks
reach the provider's `onTrackEvent` and are listed under [Events](../README.md#events).

## usePayments

The entitlement and the store actions.

```tsx
import { usePayments } from "@byarcadia-app/payments";

const { isPro, isCustomerInfoLoaded, expirationDate, managementURL } = usePayments();
```

| field                  | type                                                        | meaning                                                                                            |
| ---------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `isPro`                | `boolean`                                                   | the entitlement is active                                                                          |
| `isInTrial`            | `boolean`                                                   | the entitlement is in its trial period                                                             |
| `isReady`              | `boolean`                                                   | the app configured RevenueCat and the provider listens to it; the entitlement may still be unknown |
| `isCustomerInfoLoaded` | `boolean`                                                   | customer info has arrived, so `isPro` and `isInTrial` are known                                    |
| `expirationDate`       | `string \| null`                                            | when the entitlement ends, in ISO 8601, the trial's end during a trial; `null` without one         |
| `willRenew`            | `boolean \| null`                                           | the entitlement renews; `false` once a trial or subscription is cancelled; `null` without one      |
| `initError`            | `PaymentsError \| null`                                     | the `INIT_FAILED` error when the provider could not start                                          |
| `customerInfoError`    | `PaymentsError \| null`                                     | the start-up read's `CUSTOMER_INFO_FAILED`; `null` once customer info arrives                      |
| `managementURL`        | `string \| null`                                            | the store's page where the person manages the subscription                                         |
| `purchasePackage`      | `(pack: PurchasesPackage) => Promise<boolean \| undefined>` | buys a package ([purchasePackage and restorePurchases](#purchasepackage-and-restorepurchases))     |
| `restorePurchases`     | `() => Promise<boolean>`                                    | restores the person's purchases                                                                    |
| `translations`         | `PaymentsTranslations`                                      | the English strings merged with the provider's `translations`                                      |

It also carries the provider's `onTrackEvent`, `onError` and `offeringsConfig`, which the other
hooks read.

Customer info may never arrive: offline on a fresh install, the start-up read fails with
`CUSTOMER_INFO_FAILED`. So wait for `isCustomerInfoLoaded` where the entitlement decides what to
show, such as a screen for Pro, and never before the whole app renders.

### purchasePackage and restorePurchases

`purchasePackage(pack)` buys `pack` with `Purchases.purchasePackage` and applies the customer info
the store returns. It resolves:

- `true` when the entitlement is active after the purchase;
- `false` when the purchase fails, after `onError` gets `PURCHASE_FAILED` with `pack`, and when the
  store completes it but the entitlement stays inactive, which reaches no `onError`;
- `undefined` when the person cancels, which reaches no `onError` either.

`restorePurchases()` restores with `Purchases.restorePurchases`, applies the customer info, and
resolves `true` when it carries the entitlement. A store that fails resolves `false`, after
`onError` gets `RESTORE_FAILED`.

Neither tracks an event: the paywall hooks and `useRestore` do.

## useOfferings

The plans of the default and the rescue offering, which free trials this person can still get, and
the savings between plans.

```tsx
import { useOfferings } from "@byarcadia-app/payments";

const { isLoading, error, refetch, monthlyOffer, annualOffer, annualHasTrial } = useOfferings();
```

| option       | type               | meaning                               |
| ------------ | ------------------ | ------------------------------------- |
| `refetchKey` | `string \| number` | a new value loads the offerings again |

| field                            | type                            | meaning                                                                                                                                  |
| -------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `isLoading`                      | `boolean`                       | `true` from the first render until the first load settles, and during each later load; `false` at once when the provider failed to start |
| `error`                          | `PaymentsError \| null`         | the provider's `initError`, or else the last load's `OFFERINGS_FAILED`, which a load that succeeds clears                                |
| `refetch`                        | `() => void`                    | loads again, such as from a retry button                                                                                                 |
| `monthlyOffer`                   | `PurchasesPackage \| undefined` | the `MONTHLY` package of the default offering                                                                                            |
| `annualOffer`                    | `PurchasesPackage \| undefined` | the `ANNUAL` package of the default offering                                                                                             |
| `rescueOffer`                    | `PurchasesPackage \| undefined` | the `ANNUAL` package of the rescue offering                                                                                              |
| `monthlyHasTrial`                | `boolean`                       | this person can still get the monthly plan's free trial                                                                                  |
| `annualHasTrial`                 | `boolean`                       | this person can still get the annual plan's free trial                                                                                   |
| `annualDiscountPercentage`       | `number \| undefined`           | how much the annual plan saves over a year of the monthly plan, floored; `undefined` when it saves nothing or a price is missing         |
| `rescueOffsetDiscountPercentage` | `number \| undefined`           | how much the rescue offer saves over the annual plan, floored; `undefined` when it saves nothing or a price is missing                   |

The hook loads once the provider is ready, from the offerings the provider's `offerings` prop names.
A load that fails sends `OFFERINGS_FAILED` to `onError` and keeps the offers of the last load that
succeeded. [Store setup](store-setup.md#the-offerings) shows the catalog it reads.

A plan has a free trial when its product's introductory price is 0. On iOS the hook then asks the
store with `Purchases.checkTrialOrIntroductoryPriceEligibility`, and only an `ELIGIBLE` answer
counts: `INELIGIBLE`, `UNKNOWN`, no answer or a failed check mean no trial. A failed check sends
`TRIAL_ELIGIBILITY_FAILED` to `onError`, and the offers still load. On any other platform the SDK
cannot tell, so the free introductory price alone decides. The rescue offer has no trial flag.

## usePaywall

Drives the main paywall: the chosen plan, purchase, restore, close and the legal links.

```tsx
import { useOfferings, usePaywall } from "@byarcadia-app/payments";

const { monthlyOffer, annualOffer } = useOfferings();
const { subscriptionType, isPurchasing, handleSubscriptionTypeChange, handlePurchasePackage } =
  usePaywall({
    monthlyOffer,
    annualOffer,
    onPurchaseSuccess: () => router.back(),
    termsUrl: "https://example.com/terms",
    privacyUrl: "https://example.com/privacy",
  });
```

| option              | type                                                | meaning                                                                     |
| ------------------- | --------------------------------------------------- | --------------------------------------------------------------------------- |
| `monthlyOffer`      | `PurchasesPackage \| undefined`                     | the monthly plan, from `useOfferings`                                       |
| `annualOffer`       | `PurchasesPackage \| undefined`                     | the annual plan; a purchase does nothing until both plans are set           |
| `onClose`           | `() => void`                                        | the close button was pressed                                                |
| `onPurchaseSuccess` | `(subscriptionType: "monthly" \| "annual") => void` | a purchase left the entitlement active                                      |
| `onPurchaseFailed`  | `() => void`                                        | a purchase failed, or left the entitlement inactive; a cancel calls nothing |
| `onRestoreSuccess`  | `() => void`                                        | a restore brought the entitlement back                                      |
| `onRestoreFailed`   | `() => void`                                        | a restore found nothing, or failed                                          |
| `termsUrl`          | `string`                                            | opened with `Linking.openURL` by `handleTermsPress`                         |
| `privacyUrl`        | `string`                                            | opened with `Linking.openURL` by `handlePrivacyPress`                       |

| field                          | type                                    | meaning                                                              |
| ------------------------------ | --------------------------------------- | -------------------------------------------------------------------- |
| `subscriptionType`             | `"monthly" \| "annual"`                 | the chosen plan, `"annual"` at first                                 |
| `isPurchasing`                 | `boolean`                               | a purchase or a restore runs                                         |
| `handleSubscriptionTypeChange` | `(type: "monthly" \| "annual") => void` | chooses a plan                                                       |
| `handlePurchasePackage`        | `() => Promise<void>`                   | buys the chosen plan                                                 |
| `handleRestorePurchases`       | `() => Promise<void>`                   | restores, as [`useRestore`](#userestore) with the source `"paywall"` |
| `handleClosePress`             | `() => void`                            | calls `onClose`                                                      |
| `handleTermsPress`             | `() => void`                            | opens `termsUrl` when it is set                                      |
| `handlePrivacyPress`           | `() => void`                            | opens `privacyUrl` when it is set                                    |

Each handler tracks its event before it acts, a legal link's event even without its URL. A cancelled
purchase is tracked as `paywall_purchase_cancelled`.

A paywall runs one store action at a time. A purchase or a restore pressed while one runs does
nothing, even two taps in one frame.

## useRescuePaywall

Drives the rescue paywall, which offers one discounted plan. It works as `usePaywall` does, with no
plan to choose.

```tsx
import { useOfferings, useRescuePaywall } from "@byarcadia-app/payments";

const { rescueOffer } = useOfferings();
const { isPurchasing, handlePurchasePackage, handleClosePress } = useRescuePaywall({
  rescueOffer,
  onPurchaseSuccess: () => router.back(),
  onClose: () => router.back(),
});
```

| option              | type                            | meaning                                                                       |
| ------------------- | ------------------------------- | ----------------------------------------------------------------------------- |
| `rescueOffer`       | `PurchasesPackage \| undefined` | the rescue plan, from `useOfferings`; a purchase does nothing until it is set |
| `onClose`           | `() => void`                    | the close button was pressed                                                  |
| `onPurchaseSuccess` | `() => void`                    | a purchase left the entitlement active                                        |
| `onPurchaseFailed`  | `() => void`                    | a purchase failed, or left the entitlement inactive; a cancel calls nothing   |
| `onRestoreSuccess`  | `() => void`                    | a restore brought the entitlement back                                        |
| `onRestoreFailed`   | `() => void`                    | a restore found nothing, or failed                                            |
| `termsUrl`          | `string`                        | opened with `Linking.openURL` by `handleTermsPress`                           |
| `privacyUrl`        | `string`                        | opened with `Linking.openURL` by `handlePrivacyPress`                         |

| field                    | type                  | meaning                                                                     |
| ------------------------ | --------------------- | --------------------------------------------------------------------------- |
| `isPurchasing`           | `boolean`             | a purchase or a restore runs                                                |
| `handlePurchasePackage`  | `() => Promise<void>` | buys the rescue plan                                                        |
| `handleRestorePurchases` | `() => Promise<void>` | restores, as [`useRestore`](#userestore) with the source `"rescue_paywall"` |
| `handleClosePress`       | `() => void`          | calls `onClose`                                                             |
| `handleTermsPress`       | `() => void`          | opens `termsUrl` when it is set                                             |
| `handlePrivacyPress`     | `() => void`          | opens `privacyUrl` when it is set                                           |

## useRestore

Restores purchases from any screen, such as settings, and reports the outcome. Both paywalls
restore through it.

```tsx
import { useRestore } from "@byarcadia-app/payments";

const { restore, isRestoring } = useRestore({
  source: "settings",
  onRestoreFailed: () => showNotice(t("restore.nothingFound")),
});
```

| option             | type         | meaning                                                                       |
| ------------------ | ------------ | ----------------------------------------------------------------------------- |
| `source`           | `string`     | where the restore starts, such as `"settings"`; each of its events carries it |
| `onRestoreSuccess` | `() => void` | the restore brought the entitlement back                                      |
| `onRestoreFailed`  | `() => void` | the store found nothing, or failed                                            |

| field         | type                     | meaning                                                   |
| ------------- | ------------------------ | --------------------------------------------------------- |
| `restore`     | `() => Promise<boolean>` | restores; resolves `true` when the entitlement comes back |
| `isRestoring` | `boolean`                | a restore runs                                            |

`restore()` tracks `restore_purchases`, then `restore_purchases_success` or `restore_failed`. A
store that finds nothing and a store that fails both resolve `false` and call `onRestoreFailed`;
the failure also reaches `onError` as `RESTORE_FAILED`. A call while one runs tracks nothing and
gets that one's answer.
