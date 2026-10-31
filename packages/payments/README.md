# @byarcadia-app/payments

[RevenueCat](https://www.revenuecat.com/) in-app purchases for Expo apps. The app configures
RevenueCat; one provider tracks the person's entitlement, and hooks load offerings, drive the
paywall and restore purchases. Analytics, alerts and navigation stay in the app: the Package reports
through callbacks.

It replaces `@byarcadia-app/plutus@0.2.0`, ships ESM only, and names each `Plutus*` export
`Payments*`. `willRenew`, `customerInfoError`, `devOverride`, `useRestore`, the paywall guard and
`isTestStoreKeyInRelease` come from Grateful Me: `byarcadia-app/grateful-me-app-v2` at `7093192f`.

## Installation

```bash
pnpm add @byarcadia-app/payments react-native-purchases
```

| peer dependency          | version |
| ------------------------ | ------- |
| `react`                  | ^19.0.0 |
| `react-native`           | >= 0.86 |
| `react-native-purchases` | ^10.0.0 |

The Package ships ESM with type declarations. Metro resolves it with no extra configuration.
An app with a release-age gate lists `@byarcadia-app/*` under `minimumReleaseAgeExclude` in its
`pnpm-workspace.yaml`: one owner publishes every byArcadia Package, and a fix to one releases the
Packages that depend on it the same day.
RevenueCat's [quickstart](https://www.revenuecat.com/docs/getting-started/quickstart) covers the
dashboard and store setup.

## Quick start

Configure RevenueCat at module scope in the app's root, then wrap the app in `PaymentsProvider`:

```tsx
import { isTestStoreKeyInRelease, PaymentsProvider } from "@byarcadia-app/payments";
import Purchases, { LOG_LEVEL } from "react-native-purchases";

const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_KEY;

// RevenueCat aborts a Release build configured with a Test Store key.
if (isTestStoreKeyInRelease(apiKey)) {
  report(new Error("A Test Store key in a Release build"));
} else if (apiKey) {
  void Purchases.setLogLevel(LOG_LEVEL.ERROR);
  Purchases.configure({ apiKey });
}

export default function App() {
  return (
    <PaymentsProvider
      entitlementName="Pro"
      callbacks={{
        onError: (error) => report(error.code, error.cause),
        onTrackEvent: (name, params) => analytics.track(name, params),
      }}>
      <Root />
    </PaymentsProvider>
  );
}
```

Read the entitlement anywhere below it:

```tsx
import { usePayments } from "@byarcadia-app/payments";

const { isPro, isCustomerInfoLoaded, expirationDate } = usePayments();
```

## PaymentsProvider

| prop              | type                                    | default                                    |
| ----------------- | --------------------------------------- | ------------------------------------------ |
| `entitlementName` | `string`                                | required                                   |
| `offerings`       | `{ default?: string; rescue?: string }` | `{ default: "default", rescue: "rescue" }` |
| `devOverride`     | `boolean`                               | none: the store decides                    |
| `callbacks`       | see below                               | none                                       |
| `translations`    | `Partial<PaymentsTranslations>`         | English strings                            |

| callback                | called with                                                                   |
| ----------------------- | ----------------------------------------------------------------------------- |
| `onError`               | a `PaymentsError`                                                             |
| `onCustomerInfoUpdated` | `CustomerInfo` and the store's `{ isPro, isInTrial, expirationDate }`         |
| `onTrackEvent`          | an event name and its params, typed by `PaymentsEventMap` ([Events](#events)) |

The provider never configures RevenueCat. Once it mounts, it awaits `Purchases.isConfigured()` and
only then listens for customer info and reads it. Rendered before the app's `Purchases.configure`
call, it reports `INIT_FAILED` and stays not ready, and `useOfferings` loads nothing. So configure at
module scope, as above: a parent's `useEffect` runs after the provider's own.

Callbacks may be passed inline: the latest ones receive every event, and a new callbacks object
never starts the provider again.

`devOverride` stands in for the store in a development build. `isPro` takes its value,
`isCustomerInfoLoaded` is `true`, and the trial, expiry and renewal read as none. A Release build
ignores it, so an override the app stored never grants Pro there.

`isTestStoreKeyInRelease(apiKey)` is `true` for a RevenueCat Test Store key (`test_…`) in a Release
build, where RevenueCat aborts the app it configures with one. Skip `Purchases.configure` then: the
provider reports `INIT_FAILED` and the paywall gets no offers, but the app launches.

## Hooks

Every hook must be used inside `PaymentsProvider`.

### usePayments

| field                  | meaning                                                                       |
| ---------------------- | ----------------------------------------------------------------------------- |
| `isPro`, `isInTrial`   | the entitlement is active; it is in its trial period                          |
| `isReady`              | the app configured RevenueCat, and the provider listens to it                 |
| `isCustomerInfoLoaded` | customer info has arrived, so `isPro` and `isInTrial` are known               |
| `expirationDate`       | when the entitlement ends, in ISO 8601; `null` without one                    |
| `willRenew`            | the entitlement renews; `false` once cancelled, `null` without one            |
| `initError`            | the `INIT_FAILED` error when the provider could not start                     |
| `customerInfoError`    | the start-up read's `CUSTOMER_INFO_FAILED`; `null` once customer info arrives |
| `managementURL`        | the store's subscription management page                                      |
| `purchasePackage`      | resolves `true` on success, `false` on a failure, `undefined` on a cancel     |
| `restorePurchases`     | resolves `true` when the restored purchases carry the entitlement             |
| `translations`         | the English strings merged with the provider's `translations`                 |

### useOfferings

```tsx
const { isLoading, error, refetch, monthlyOffer, annualOffer, annualHasTrial } = useOfferings();
```

It returns the monthly and annual packages of the default offering and the annual package of the
rescue offering. `isLoading` is `true` from the first render until the offerings arrive, and
`false` at once when the SDK failed to start. `error` holds `OFFERINGS_FAILED` or the provider's
`initError`; `refetch()` loads again, and so does a new `refetchKey` option.

`monthlyHasTrial` and `annualHasTrial` are `true` only when this person can still get the free
trial. On iOS that takes a free intro price and an ELIGIBLE answer from the store; elsewhere the
free intro price alone decides. `annualDiscountPercentage` and `rescueOffsetDiscountPercentage`
give the floored saving of annual over monthly, and of rescue over annual.

### usePaywall and useRescuePaywall

```tsx
const { subscriptionType, isPurchasing, handleSubscriptionTypeChange, handlePurchasePackage } =
  usePaywall({
    monthlyOffer,
    annualOffer,
    onPurchaseSuccess: () => router.back(),
    termsUrl: "https://example.com/terms",
    privacyUrl: "https://example.com/privacy",
  });
```

`usePaywall` drives the main paywall: the chosen plan (annual by default), purchase, restore, close
and the legal links. `useRescuePaywall` does the same for the single `rescueOffer`. Both take
`onClose`, `onPurchaseSuccess`, `onPurchaseFailed`, `onRestoreSuccess` and `onRestoreFailed`, and
report each step to `onTrackEvent`. A cancelled purchase is tracked as `paywall_purchase_cancelled`
and calls no failure callback.

A paywall runs one store action at a time. A purchase or restore pressed while one runs does
nothing, even two taps in one frame, and `isPurchasing` covers both.

### useRestore

```tsx
const { restore, isRestoring } = useRestore({
  source: "settings",
  onRestoreFailed: () => showNotice(t("restore.nothingFound")),
});
```

`restore()` resolves `true` when the restored purchases carry the entitlement, and calls
`onRestoreSuccess`. A store that finds nothing and a store that fails both resolve `false` and call
`onRestoreFailed`. A call while one runs gets that one's answer. Both paywalls restore through it,
with `source` `"paywall"` and `"rescue_paywall"`.

## Events

`onTrackEvent` receives each event with its params, as `PaymentsEventMap` types them. A handler
written as `(name, params)` sees `params` narrow with `name`.

| event                               | params                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------- |
| `paywall_subscription_type_changed` | `{ type: "monthly" \| "annual" }`                                                   |
| `paywall_purchase_package`          | main paywall `{ type, is_rescue_offer: false }`, rescue `{ is_rescue_offer: true }` |
| `paywall_purchase_success`          | as `paywall_purchase_package`                                                       |
| `paywall_purchase_cancelled`        | as `paywall_purchase_package`                                                       |
| `paywall_purchase_failed`           | as `paywall_purchase_package`                                                       |
| `paywall_close_button_pressed`      | `{ is_rescue_offer }`                                                               |
| `paywall_terms_pressed`             | `{ is_rescue_offer }`                                                               |
| `paywall_privacy_pressed`           | `{ is_rescue_offer }`                                                               |
| `restore_purchases`                 | `{ source }`, as `useRestore` got it                                                |
| `restore_purchases_success`         | `{ source }`                                                                        |
| `restore_failed`                    | `{ source }`; the store found nothing or failed                                     |

## Errors

Errors reach `callbacks.onError` as plain `PaymentsError` objects: `code`, `message`, the SDK's
`cause`, and the `package` on a failed purchase. `errors` builds them, e.g.
`errors.PURCHASE_FAILED(cause, pack)`.

| code                       | when                                                                          |
| -------------------------- | ----------------------------------------------------------------------------- |
| `INIT_FAILED`              | the provider mounts before the app configured RevenueCat, or the check throws |
| `CUSTOMER_INFO_FAILED`     | reading customer info right after start fails                                 |
| `PURCHASE_FAILED`          | a purchase fails; a cancel is not a failure                                   |
| `OFFERINGS_FAILED`         | loading offerings fails                                                       |
| `TRIAL_ELIGIBILITY_FAILED` | the iOS trial eligibility check fails; the offers still load                  |
| `RESTORE_FAILED`           | restoring purchases fails                                                     |

A minor release may add a code while the Package is 0.x, so keep a `default` branch in a `switch`
over `error.code`.

## Translations

`PaymentsTranslations` holds the `title` and `message` of `purchaseError` and `restoreError`, with
English defaults. Pass replacements to the provider's `translations`, and read the merged strings
from `usePayments().translations`, e.g. for an alert after `onPurchaseFailed`.

## License

MIT
