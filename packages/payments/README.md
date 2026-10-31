# @byarcadia-app/payments

[RevenueCat](https://www.revenuecat.com/) in-app purchases for Expo apps. One provider configures the
SDK and tracks the person's entitlement; hooks load offerings and drive the paywall. Analytics,
alerts and navigation stay in the app: the Package reports through callbacks.

It replaces `@byarcadia-app/plutus@0.2.0`, with the same behaviour, ESM only, and each `Plutus*` name as `Payments*`.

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

Wrap the app in `PaymentsProvider`:

```tsx
import { PaymentsProvider } from "@byarcadia-app/payments";

export default function App() {
  return (
    <PaymentsProvider
      apiKey={process.env.EXPO_PUBLIC_REVENUECAT_KEY ?? ""}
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
| `apiKey`          | `string`                                | required                                   |
| `entitlementName` | `string`                                | required                                   |
| `logLevel`        | `LOG_LEVEL`                             | `LOG_LEVEL.ERROR`                          |
| `offerings`       | `{ default?: string; rescue?: string }` | `{ default: "default", rescue: "rescue" }` |
| `callbacks`       | see below                               | none                                       |
| `translations`    | `Partial<PaymentsTranslations>`         | English strings                            |

| callback                | called with                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| `onError`               | a `PaymentsError`                                                                          |
| `onCustomerInfoUpdated` | `CustomerInfo` and `{ isPro, isInTrial, expirationDate }`                                  |
| `onTrackEvent`          | an event name and optional `PaymentsEventParams`, from `usePaywall` and `useRescuePaywall` |

The provider configures RevenueCat once per `apiKey` and `logLevel`. Callbacks may be passed
inline: the latest ones receive every event, and a new callbacks object never configures the SDK
again. An empty `apiKey` does not configure the SDK; `onError` receives `INIT_FAILED`.

## Hooks

Every hook must be used inside `PaymentsProvider`.

### usePayments

| field                  | meaning                                                                   |
| ---------------------- | ------------------------------------------------------------------------- |
| `isPro`, `isInTrial`   | the entitlement is active; it is in its trial period                      |
| `isReady`              | the SDK is configured                                                     |
| `isCustomerInfoLoaded` | customer info has arrived, so `isPro` and `isInTrial` are known           |
| `expirationDate`       | when the entitlement ends, in ISO 8601; `null` without one                |
| `initError`            | the `INIT_FAILED` error when the SDK could not start                      |
| `managementURL`        | the store's subscription management page                                  |
| `purchasePackage`      | resolves `true` on success, `false` on a failure, `undefined` on a cancel |
| `restorePurchases`     | resolves `true` when the restored purchases carry the entitlement         |
| `translations`         | the English strings merged with the provider's `translations`             |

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

## Errors

Errors reach `callbacks.onError` as plain `PaymentsError` objects: `code`, `message`, the SDK's
`cause`, and the `package` on a failed purchase. `errors` builds them, e.g.
`errors.PURCHASE_FAILED(cause, pack)`.

| code                       | when                                                         |
| -------------------------- | ------------------------------------------------------------ |
| `INIT_FAILED`              | the SDK fails to start, or `apiKey` is empty                 |
| `CUSTOMER_INFO_FAILED`     | reading customer info right after start fails                |
| `PURCHASE_FAILED`          | a purchase fails; a cancel is not a failure                  |
| `OFFERINGS_FAILED`         | loading offerings fails                                      |
| `TRIAL_ELIGIBILITY_FAILED` | the iOS trial eligibility check fails; the offers still load |
| `RESTORE_FAILED`           | restoring purchases fails                                    |

A minor release may add a code while the Package is 0.x, so keep a `default` branch in a `switch`
over `error.code`.

## Translations

`PaymentsTranslations` holds the `title` and `message` of `purchaseError` and `restoreError`, with
English defaults. Pass replacements to the provider's `translations`, and read the merged strings
from `usePayments().translations`, e.g. for an alert after `onPurchaseFailed`.

## License

MIT
