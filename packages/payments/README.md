# @byarcadia-app/payments

[RevenueCat](https://www.revenuecat.com/) in-app purchases for Expo apps. The app configures
RevenueCat; one provider tracks the person's entitlement, and hooks load offerings, drive the
paywall and restore purchases. Analytics, alerts and navigation stay in the app: the Package reports
through callbacks.

It replaces `@byarcadia-app/plutus@0.2.0`, ships ESM only, and names each `Plutus*` export
`Payments*`. `willRenew`, `customerInfoError`, `devOverride`, `useRestore`, the paywall guard and
`isTestStoreKeyInRelease` come from Grateful Me: `byarcadia-app/grateful-me-app-v2` at `7093192f`.

## Guides

- [Store setup](docs/store-setup.md): RevenueCat and App Store Connect, from a new project to the
  offerings the hooks read.
- [PaymentsProvider](docs/provider.md): each prop and callback, and how the provider starts.
- [Hooks](docs/hooks.md): each option and return value of every hook.
- [Errors](docs/errors.md): each code, where it reaches the app, and how the app handles it.
- [Translations](docs/translations.md): the default strings and how to replace them.

## Setup

The app installs RevenueCat and configures it once, at module scope in its root layout. The
Package never calls `Purchases.configure` itself.

```bash
pnpm add @byarcadia-app/payments react-native-purchases
```

```tsx
// app/_layout.tsx
import { isTestStoreKeyInRelease, PaymentsProvider } from "@byarcadia-app/payments";
import { Stack } from "expo-router";
import Purchases, { LOG_LEVEL } from "react-native-purchases";

const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_KEY;

// RevenueCat aborts a Release build configured with a Test Store key.
if (isTestStoreKeyInRelease(apiKey)) {
  report(new Error("A Test Store key in a Release build"));
} else if (apiKey) {
  void Purchases.setLogLevel(LOG_LEVEL.ERROR);
  Purchases.configure({ apiKey });
}

export default function RootLayout() {
  return (
    <PaymentsProvider
      entitlementName="Pro"
      callbacks={{
        onError: (error) => report(error.code, error.cause),
        onTrackEvent: trackPayments,
      }}>
      <Stack />
    </PaymentsProvider>
  );
}
```

Read the entitlement on any screen below it:

```tsx
import { usePayments } from "@byarcadia-app/payments";

const { isPro, isCustomerInfoLoaded, expirationDate } = usePayments();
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

| field                  | meaning                                                                                                           |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `isPro`, `isInTrial`   | the entitlement is active; it is in its trial period                                                              |
| `isReady`              | the app configured RevenueCat, and the provider listens to it                                                     |
| `isCustomerInfoLoaded` | customer info has arrived, so `isPro` and `isInTrial` are known                                                   |
| `expirationDate`       | when the entitlement ends, in ISO 8601; `null` without one                                                        |
| `willRenew`            | the entitlement renews; `false` once cancelled, `null` without one                                                |
| `initError`            | the `INIT_FAILED` error when the provider could not start                                                         |
| `customerInfoError`    | the start-up read's `CUSTOMER_INFO_FAILED`; `null` once customer info arrives                                     |
| `managementURL`        | the store's subscription management page                                                                          |
| `purchasePackage`      | resolves `true` with the entitlement active after it, `false` on a failure or without it, `undefined` on a cancel |
| `restorePurchases`     | resolves `true` when the restored purchases carry the entitlement                                                 |
| `translations`         | the English strings merged with the provider's `translations`                                                     |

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
const { restore, isRestoring } = useRestore<RestoreSource>({
  source: "settings",
  onRestoreFailed: () => showNotice(t("restore.nothingFound")),
});
```

`restore()` resolves `true` when the restored purchases carry the entitlement, and calls
`onRestoreSuccess`. A store that finds nothing and a store that fails both resolve `false` and call
`onRestoreFailed`. A call while one runs gets that one's answer. Both paywalls restore through it,
with `source` `"paywall"` and `"rescue_paywall"`.

Each call names `RestoreSource`, the app's union of the sources it restores from, the one its
`onTrackEvent` handler is typed with ([Events](#events)). TypeScript refuses a `source` outside it,
and any `source` in a call that names no union.

## Events

`onTrackEvent` receives each event with its params, as `PaymentsEventMap` types them. A handler
written as `(name, params)` sees `params` narrow with `name`.

| event                               | params                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `paywall_subscription_type_changed` | `{ type: "monthly" \| "annual" }`                                            |
| `paywall_purchase_package`          | `{ type, is_rescue_offer }`: the plan, or `"rescue"` on the rescue paywall   |
| `paywall_purchase_success`          | as `paywall_purchase_package`                                                |
| `paywall_purchase_cancelled`        | as `paywall_purchase_package`                                                |
| `paywall_purchase_failed`           | as `paywall_purchase_package`                                                |
| `paywall_close_button_pressed`      | `{ is_rescue_offer }`                                                        |
| `paywall_terms_pressed`             | `{ is_rescue_offer }`                                                        |
| `paywall_privacy_pressed`           | `{ is_rescue_offer }`                                                        |
| `restore_purchases`                 | `{ source }`: `"paywall"`, `"rescue_paywall"` or a source of the app's union |
| `restore_purchases_success`         | `{ source }`                                                                 |
| `restore_failed`                    | `{ source }`; the store found nothing or failed                              |

Each param is a literal from a closed list or a boolean, and every call of an event carries all of
its params, so a registry that declares them takes each event as it arrives. The app names the
sources it gives `useRestore` once, as a union, and types its handler with it:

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

## Testing

`@byarcadia-app/payments/testing` stands in for `react-native-purchases` in a Consumer App's tests.
A paywall screen renders on Node over it, without the native module and without `vi.mock`. It
imports no test runner. In the app's Vitest config, point the SDK at it and inline the Package:
Vitest hands a dependency to Node, which ignores the alias.

```ts
export default defineConfig({
  resolve: {
    alias: [{ find: /^react-native-purchases$/, replacement: "@byarcadia-app/payments/testing" }],
  },
  test: {
    server: { deps: { inline: ["@byarcadia-app/payments"] } },
  },
});
```

The app swaps `react-native` itself, as any React Native test on Node does. A test then gives the
fake its answers:

```tsx
import Purchases, {
  customerInfo,
  entitlement,
  purchaseResult,
  resetFakePurchases,
  standardOfferings,
} from "@byarcadia-app/payments/testing";

beforeEach(() => resetFakePurchases());

it("unlocks Pro after the annual purchase", async () => {
  Purchases.getOfferings = () => Promise.resolve(standardOfferings());
  Purchases.purchasePackage = (pkg) =>
    Promise.resolve(purchaseResult(customerInfo([entitlement()]), pkg));

  render(
    <PaymentsProvider entitlementName="Pro">
      <Paywall />
    </PaymentsProvider>,
  );
  // …
});
```

The default export is the SDK, so the app's own `import Purchases from "react-native-purchases"`
gets the same object. After `resetFakePurchases()` it is a fresh install on a configured SDK:
`isConfigured` resolves `true`, `getCustomerInfo` a person who owns nothing, and the eligibility
check `{}`. `getOfferings`, `purchasePackage` and `restorePurchases` reject, naming themselves, until
the test answers them: assign the method, or spy with the runner, as in
`vi.spyOn(Purchases, "getOfferings").mockResolvedValue(standardOfferings())`.
`emitCustomerInfo(info)` does what the native SDK does when RevenueCat reports new customer info,
such as a renewal.

The fake implements the calls the Package makes, plus `configure` and `setLogLevel`; any other SDK
method is `undefined` on it. Of the SDK's enums it exports `LOG_LEVEL` and
`INTRO_ELIGIBILITY_STATUS` whole, `PURCHASES_ERROR_CODE` with `PURCHASE_CANCELLED_ERROR`,
`STORE_PROBLEM_ERROR`, `NETWORK_ERROR`, `PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR` and
`PURCHASE_NOT_ALLOWED_ERROR`, and `PACKAGE_TYPE` with `ANNUAL` and `MONTHLY`.

| fixture                                                  | builds                                                                                  |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `entitlement(overrides?)`                                | an active, renewing `ENTITLEMENT` (`"Pro"`) bought on the annual plan                   |
| `customerInfo(active?, managementURL?)`                  | a person who owns the `active` entitlements; none is a fresh install                    |
| `annualPackage()`, `monthlyPackage()`, `rescuePackage()` | the plans at 99,99 zł with a free week, 14,99 zł, and the rescue at 69,99 zł            |
| `offering(id, packages)`, `offerings(...list)`           | the answer to `getOfferings`; the first offering is `current`                           |
| `standardOfferings()`                                    | `default` with annual and monthly, and `rescue`                                         |
| `purchaseResult(info, pkg)`                              | the answer to `purchasePackage`                                                         |
| `purchasesError(code)`                                   | what the SDK throws, with the iOS SDK's message; `PURCHASE_CANCELLED_ERROR` is a cancel |
| `eligibility(productId, status)`                         | the eligibility answer for one product                                                  |
| `freeWeek`, `discountedFirstMonth`                       | intro prices: a free trial, and a paid first month                                      |

## Agent skill

The Package ships an agent skill for the Consumer App's coding agent,
`skills/byarcadia-app-payments/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
which errors to report and which to show, tests over the `./testing` fake, and the migration between
versions, for the version installed. Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.7.4 experimental_sync
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## License

MIT
