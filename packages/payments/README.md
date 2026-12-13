# @byarcadia-app/payments

[RevenueCat](https://www.revenuecat.com/) in-app purchases for Expo apps. The app configures
RevenueCat; one provider tracks the person's entitlement, and hooks load offerings, drive the
paywall and restore purchases. Analytics, alerts, copy and navigation stay in the app: the Package
reports through callbacks.

## Install

```bash
pnpm add @byarcadia-app/payments react-native-purchases
```

## Peers

| peer dependency          | version |
| ------------------------ | ------- |
| `react`                  | ^19.0.0 |
| `react-native`           | >= 0.88 |
| `react-native-purchases` | ^10.0.0 |

## Setup

The app installs RevenueCat, configures it once at module scope in its root layout, and hands the
configured `Purchases` to `PaymentsProvider` as `purchases`. The Package never configures the SDK:
its `PaymentsPurchases` type leaves out `configure` and `setLogLevel`, and it imports only types from
`react-native-purchases`.

```tsx
// src/app/_layout.tsx
import {
  isTestStoreKeyInRelease,
  PaymentsProvider,
  type PaymentsOperation,
  shouldReportPaymentsError,
} from "@byarcadia-app/payments";
import { Stack } from "expo-router";
import Purchases, { LOG_LEVEL } from "react-native-purchases";

import { captureException } from "@/infra/error-reporting";

const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_KEY;
let isConfigured = false;

// RevenueCat aborts a Release build configured with a Test Store key.
if (isTestStoreKeyInRelease(apiKey)) {
  captureException(new Error("A Test Store key in a Release build"), {
    operation: "payments.configure",
  });
} else if (apiKey) {
  void Purchases.setLogLevel(LOG_LEVEL.ERROR);
  Purchases.configure({ apiKey });
  isConfigured = true;
}

// The failures the app reports, by the policy of Errors below.
function reportPayments(cause: unknown, { operation }: { operation: PaymentsOperation }) {
  if (shouldReportPaymentsError(cause, { operation, isConfigured })) {
    captureException(cause, { operation: `payments.${operation}` });
  }
}

export default function RootLayout() {
  return (
    <PaymentsProvider
      purchases={Purchases}
      entitlementName="Pro"
      callbacks={{
        onError: reportPayments,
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

Metro resolves the Package with no extra configuration. RevenueCat's [quickstart](https://www.revenuecat.com/docs/getting-started/quickstart) covers the
dashboard and store setup.

## Store setup

This walkthrough sets up iOS subscriptions in RevenueCat and App Store Connect. It ends with what
the hooks read: a monthly and an annual plan in one offering, a free trial on the annual plan, and
a rescue offer, one discounted annual plan in a second offering. A Lifetime unlock in either
offering is optional: [A Lifetime unlock](#a-lifetime-unlock) adds one.
RevenueCat's [quickstart](https://www.revenuecat.com/docs/getting-started/quickstart) covers Google Play.

| RevenueCat object | identifier                         | holds                                     | read as                                       |
| ----------------- | ---------------------------------- | ----------------------------------------- | --------------------------------------------- |
| entitlement       | the app's `entitlementName`: `Pro` | all three products                        | `usePayments().isPro`                         |
| offering          | `default`                          | the monthly and the annual product        | `useOfferings().monthlyOffer`, `.annualOffer` |
| offering          | `rescue`                           | the rescue product, in its Annual package | `useOfferings().rescueOffer`                  |

1. **Before you start.** An Apple Developer Program membership with the Paid Apps Agreement
   accepted in App Store Connect (without it, creating a subscription fails with no error), a
   RevenueCat account, and `ios.bundleIdentifier` in the Expo config.
2. **Create the RevenueCat project** with React Native as its platform. The wizard proposes a `Pro`
   entitlement with monthly and yearly packages: accept them. It ends with a Test Store key,
   `test_…`, for development builds: RevenueCat aborts a Release build configured with it
   ([A Test Store key in a Release build](#a-test-store-key-in-a-release-build)).
3. **Register the app in App Store Connect** under the same bundle identifier. With EAS, meet the
   [EAS Submit prerequisites](https://docs.expo.dev/submit/ios/), then build and submit once.
4. **Connect RevenueCat to App Store Connect.** Under Apps & providers, add an App Store app with
   the exact bundle identifier, then fill in its **In-app purchase key** and its **App Store
   Connect API key**, both from App Store Connect.
5. **Turn on Apple's server notifications.** In the app's settings in RevenueCat, press **Apply in
   App Store Connect** under Apple App Store Server Notifications.
6. **Configure RevenueCat in the app** with the public API key the app's settings show, as
   [Setup](#setup) does. Keep it in `.env.local` as `EXPO_PUBLIC_REVENUECAT_KEY`; an EAS build
   reads it from the [EAS environment](https://docs.expo.dev/eas/environment-variables/) its build
   profile names. RevenueCat gives each store its own key, so an app on both picks one by
   `Platform.OS`. `entitlementName` matches the entitlement's identifier exactly, case included.
7. **Create the subscriptions in App Store Connect.** Make a subscription group, such as `Pro`
   (a person holds one subscription of a group at a time), and add three subscriptions to it:

   | plan    | product ID              | duration |
   | ------- | ----------------------- | -------- |
   | monthly | `myapp_699_pro`         | 1 month  |
   | annual  | `myapp_3499_pro`        | 1 year   |
   | rescue  | `myapp_2499_pro_rescue` | 1 year   |

   The rescue plan costs less than the annual one; `rescueOffsetDiscountPercentage` is `undefined`
   when it costs as much or more. Fill each product's localization, or it stays Missing Metadata,
   and set its price in USD and its countries: App Store Connect converts the price to each other
   currency, so review the regional prices before launch. The first subscription goes to review
   with a new app version. For the free trial, open the annual subscription, press **+** under
   Subscription Prices, pick **Create Introductory Offer**, and set its type to **Free** and its
   duration to **1 Week**. A free introductory offer on the monthly plan shows as `monthlyHasTrial`
   the same way; one on the rescue plan is not read.

8. **Build the product catalog in RevenueCat.** Import the three products under Product catalog,
   attach all three to the entitlement (so the rescue plan grants it too), and fill two offerings:

   | offering  | package                | product                 |
   | --------- | ---------------------- | ----------------------- |
   | `default` | Monthly, `$rc_monthly` | `myapp_699_pro`         |
   | `default` | Annual, `$rc_annual`   | `myapp_3499_pro`        |
   | `rescue`  | Annual, `$rc_annual`   | `myapp_2499_pro_rescue` |

   `useOfferings` finds a plan by its package's type, never by its product ID, and reads each
   offering by its identifier, so the offering RevenueCat marks current makes no difference. A
   product in a custom package is never read. Offerings with other identifiers go to the
   provider's `offerings` prop.

9. **Test.** A development build with the Test Store key runs purchases with no App Store account.
   On a device, StoreKit's
   [sandbox](https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox)
   runs them against App Store Connect with a sandbox Apple ID. The app's unit tests use
   [`./testing`](#testing).

## PaymentsProvider

| prop              | type                                    | default                                    |
| ----------------- | --------------------------------------- | ------------------------------------------ |
| `entitlementName` | `string`                                | required                                   |
| `offerings`       | `{ default?: string; rescue?: string }` | `{ default: "default", rescue: "rescue" }` |
| `devOverride`     | `boolean`                               | none: the store decides                    |
| `callbacks`       | see below                               | none                                       |

| callback                | called with                                                           | when                                                                                             |
| ----------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `onError`               | the `cause` and `{ operation }` ([Errors](#errors))                   | each failure of the provider or a hook                                                           |
| `onCustomerInfoUpdated` | `CustomerInfo` and the store's `{ isPro, isInTrial, expirationDate }` | each time customer info arrives: the start-up read, the SDK's listener, a purchase, a restore    |
| `onTrackEvent`          | an event name and its params, typed by `PaymentsEventMap` (Events)    | each event a hook tracks                                                                         |
| `onPurchaseApproved`    | nothing                                                               | once, when customer info grants the entitlement while a purchase that resolved `"pending"` waits |

`onCustomerInfoUpdated` gets what the store says, even while `devOverride` stands in for it.

Callbacks may be passed inline: the latest ones receive every event, and a new callbacks object
never starts the provider again. A new `entitlementName` takes effect with the next customer info.

### Start-up

The provider never configures RevenueCat. Once it mounts, it:

1. awaits `purchases.isConfigured()`. When it resolves `false`, the provider reports `INIT_FAILED`,
   whose `cause` says to configure the SDK before rendering `PaymentsProvider`. When the
   check throws, `INIT_FAILED` carries what it threw. Either way `initError` holds the error,
   `isReady` stays `false`, and the provider goes no further.
2. listens for the SDK's customer info updates and sets `isReady`. `useOfferings` starts loading.
3. reads customer info with `purchases.getCustomerInfo()`. When the listener delivers customer info
   first, the read's answer is dropped. A read that fails reports `CUSTOMER_INFO_FAILED`, and unless
   customer info arrived meanwhile, `customerInfoError` holds it until some does.

The provider checks once per mount. Rendered before the app's `Purchases.configure` call, it stays
failed until it mounts again, and `useOfferings` loads nothing. So configure at module scope, as
above: a parent's `useEffect` runs after the provider's own. On unmount the provider removes its
listener.

### Customer info

Each customer info that arrives sets these fields of `usePayments()`, then calls
`onCustomerInfoUpdated`:

| field                  | from the customer info                                              |
| ---------------------- | ------------------------------------------------------------------- |
| `isPro`                | the entitlement named `entitlementName` is in `entitlements.active` |
| `isInTrial`            | that entitlement's `periodType` is `TRIAL`                          |
| `isLifetime`           | `isPro`, and that entitlement's `expirationDate` is `null`          |
| `expirationDate`       | that entitlement's `expirationDate`, or `null` without one          |
| `willRenew`            | that entitlement's `willRenew`, or `null` without the entitlement   |
| `managementURL`        | its `managementURL`                                                 |
| `isCustomerInfoLoaded` | `true`                                                              |
| `customerInfoError`    | `null`                                                              |

### devOverride

In a development build, where `__DEV__` is `true`, `devOverride` stands in for the store. `isPro`
takes its value, `isCustomerInfoLoaded` is `true`, `isInTrial` and `isLifetime` are `false`, and
`expirationDate` and `willRenew` are `null`. `undefined` leaves the store to decide. The provider still reads customer
info. A Release build ignores the prop, so an override the app stored never grants Pro there.

### A Test Store key in a Release build

`isTestStoreKeyInRelease(apiKey)` is `true` for a RevenueCat Test Store key (`test_…`) in a Release
build, where RevenueCat aborts the app it configures with one. Skip `Purchases.configure` then: the
provider reports `INIT_FAILED`, `useOfferings` stops loading with that error and the paywall gets no
offers, but the app launches.

## Hooks

Every hook must be used inside `PaymentsProvider`.

### usePayments

| field                  | meaning                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `isPro`, `isInTrial`   | the entitlement is active; it is in its trial period                                    |
| `isLifetime`           | the entitlement has no end date: the person bought a Lifetime unlock                    |
| `isReady`              | the app configured RevenueCat, and the provider listens to it                           |
| `isCustomerInfoLoaded` | customer info has arrived, so `isPro` and `isInTrial` are known                         |
| `expirationDate`       | when the entitlement ends, in ISO 8601; `null` without one, and `null` with no end date |
| `willRenew`            | the entitlement renews; `false` once cancelled, `null` without one                      |
| `initError`            | the `INIT_FAILED` error when the provider could not start                               |
| `customerInfoError`    | the start-up read's `CUSTOMER_INFO_FAILED`; `null` once customer info arrives           |
| `managementURL`        | the store's subscription management page; `null` without an active subscription         |

`expirationDate` is `null` in two cases: with `isPro` `false`, the person has no entitlement; with
`isPro` `true`, the entitlement has no end date, and `isLifetime` is `true`. `willRenew` does not tell
a Lifetime unlock apart, as RevenueCat's SDKs disagree on its value for one: read `isLifetime`.

`usePayments` holds entitlement state only. A purchase and a restore go through
[`usePurchaseFlow`](#usepurchaseflow).

Customer info may never arrive: offline on a fresh install, the start-up read fails with
`CUSTOMER_INFO_FAILED`. So wait for `isCustomerInfoLoaded` where the entitlement decides what to
show, such as a screen for Pro, and never before the whole app renders.

### useOfferings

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

### usePaywall

One hook drives both paywalls. `variant` picks the main paywall, with a monthly and an annual plan,
or the rescue paywall, which offers one discounted package: the annual plan or a Lifetime unlock.

```tsx
const { monthlyOffer, annualOffer, rescueOffer } = useOfferings();

const { subscriptionType, isPurchasing, handleSubscriptionTypeChange, handlePurchasePackage } =
  usePaywall({
    variant: "main",
    monthlyOffer,
    annualOffer,
    termsUrl: "https://example.com/terms",
    privacyUrl: "https://example.com/privacy",
  });

const rescue = usePaywall({ variant: "rescue", rescueOffer });
```

| option                        | meaning                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `variant`                     | `"main"` or `"rescue"`                                                                                                  |
| `monthlyOffer`, `annualOffer` | `"main"`: the plans from `useOfferings`; a purchase resolves `"failed"` while the chosen plan has no offer              |
| `rescueOffer`                 | `"rescue"`: the package to sell, `rescueOffer` or `rescueLifetimeOffer`; a purchase resolves `"failed"` until it is set |
| `onClose`                     | the close button was pressed                                                                                            |
| `termsUrl`, `privacyUrl`      | opened with `Linking.openURL` by `handleTermsPress` and `handlePrivacyPress`                                            |

| field                                              | meaning                                                                                  |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `isPurchasing`                                     | a purchase or a restore runs, from this screen or another                                |
| `handlePurchasePackage`                            | buys the chosen plan, or the rescue package; resolves a `PurchaseOutcome`                |
| `handleRestorePurchases`                           | restores, with the source `"paywall"` or `"rescue_paywall"`; resolves a `RestoreOutcome` |
| `handleClosePress`                                 | calls `onClose`                                                                          |
| `handleTermsPress`, `handlePrivacyPress`           | open `termsUrl` and `privacyUrl` when set                                                |
| `subscriptionType`, `handleSubscriptionTypeChange` | `"main"` only: the chosen plan, `"annual"` at first, and the call that picks             |

Each handler tracks its event before it acts, a legal link's event even without its URL, and every
event carries `is_rescue_offer`. A purchase and a restore are `usePurchaseFlow`'s: the outcome and
the events are the ones it names, and the paywall adds no callback for them. A purchase with no offer
for the chosen plan resolves `"failed"` with no store call, event or `onError`. The rescue paywall
names its plan from the package's type: `"rescue"` for an `ANNUAL` package, `"rescue_lifetime"` for
a `LIFETIME` one.

### usePurchaseFlow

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
`true`, and the provider calls `onPurchaseApproved` once. A purchase or restore that grants the
entitlement first answers the person, and the callback is not called. The app shows the person a
waiting state for `"pending"`, never a failure.

One purchase or restore runs at a time under a `PaymentsProvider`, from any screen. A call while one
runs, even two taps in one frame or a restore from a second screen while the paywall purchases,
resolves `"busy"` at once: no store call, no event, no app callback and no `onError`. Show the
person nothing for `"busy"`; the action that runs shows its own state, and `pending` says so.

Each call names `RestoreSource`, the app's union of the sources it restores from, the one its
`onTrackEvent` handler is typed with (Events). TypeScript refuses a `source` outside it,
and any `source` in a call that names no union. `PurchaseOutcome` and `RestoreOutcome` are exported.

## A Lifetime unlock

A Lifetime unlock is a one-time purchase that grants the app's entitlement with no end date: the
entitlement a subscription grants, so `isPro` gates both, and `isLifetime` tells its buyer apart.

### In the store

The app may sell a Lifetime unlock in the default offering, in the rescue offering, or in both. On
top of the subscriptions' setup in App Store Connect and RevenueCat, it takes these steps:

1. **Create the product in App Store Connect.** Under In-App Purchases, not Subscriptions, add a
   **Non-Consumable** product, such as `myapp_9999_pro_lifetime`, and a cheaper one for the rescue
   offering, such as `myapp_6999_pro_lifetime_rescue`. Fill its localization and price as for a
   subscription. Family Sharing is the app's choice, and once on for a product it cannot be turned
   off.
2. **Attach it in RevenueCat.** Import the product, attach it to the same entitlement as the
   subscriptions, and put it in the Lifetime package of its offering:

   | offering  | package                  | product                          | read as                              |
   | --------- | ------------------------ | -------------------------------- | ------------------------------------ |
   | `default` | Lifetime, `$rc_lifetime` | `myapp_9999_pro_lifetime`        | `useOfferings().lifetimeOffer`       |
   | `rescue`  | Lifetime, `$rc_lifetime` | `myapp_6999_pro_lifetime_rescue` | `useOfferings().rescueLifetimeOffer` |

3. **Keep Apple's server notifications reaching RevenueCat**: under Apple App Store Server
   Notifications in the app's settings in RevenueCat, **Apply in App Store Connect** turns them on.
   A refund reaches RevenueCat only through them: without them, a person refunded for a Lifetime
   unlock keeps the entitlement, which never expires.

A consumable, such as a pack of credits, grants no entitlement: the app sells it through
`react-native-purchases` itself.

### On the paywall

The rescue paywall sells the rescue offering's Lifetime unlock as it sells the annual plan, and
tracks it as `"rescue_lifetime"`. `rescueLifetimeDiscountPercentage` says how much it saves:

```tsx
const { rescueLifetimeOffer } = useOfferings();

const rescue = usePaywall({ variant: "rescue", rescueOffer: rescueLifetimeOffer });
```

The main paywall's switch holds the monthly and the annual plan. A paywall that shows a Lifetime
unlock beside them keeps `usePaywall` for those two, the restore, the close and the legal links,
and buys the third card through `usePurchaseFlow`, under the same lock. The flow's source,
`"paywall"`, is the main paywall's own. The app keeps which card is chosen, and its buy button
calls `paywall.handlePurchasePackage()` for a subscription or `buyLifetime()`:

```tsx
const { monthlyOffer, annualOffer, lifetimeOffer } = useOfferings();
const paywall = usePaywall({ variant: "main", monthlyOffer, annualOffer });
const { purchase } = usePurchaseFlow<"paywall">("paywall");

const buyLifetime = (): Promise<PurchaseOutcome> =>
  lifetimeOffer ? purchase(lifetimeOffer, "lifetime") : Promise.resolve("failed");
```

Offer a Lifetime unlock to a person without Pro. A subscriber who buys one keeps paying for the
subscription: neither the store nor RevenueCat cancels it, and the Package has no upgrade flow.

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

## Errors

A store call that fails never throws into the app. It reaches `callbacks.onError(cause, { operation })`
from every hook instance that makes the call, in the shape of `error-reporting`'s
`captureException`, so the app passes one straight to the other. `cause` is what the SDK threw. Some
failures are also held in a hook's state as a `PaymentsError`:

```ts
interface PaymentsError {
  readonly code: PaymentsErrorCode;
  readonly message: string; // a fixed English sentence for logs
  readonly cause?: unknown; // what the SDK threw
  readonly package?: PurchasesPackage; // the package a failed purchase tried to buy
}
```

| `operation`             | code                       | when                                                                          | also held in                                      |
| ----------------------- | -------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------- |
| `"init"`                | `INIT_FAILED`              | the provider mounts before the app configured RevenueCat, or the check throws | `usePayments().initError`, `useOfferings().error` |
| `"customerInfo"`        | `CUSTOMER_INFO_FAILED`     | reading customer info right after start fails                                 | `usePayments().customerInfoError`                 |
| `"purchase"`            | `PURCHASE_FAILED`          | a purchase fails; a cancel is not a failure                                   | `purchase` resolves `"failed"`                    |
| `"purchase"`            | `PURCHASE_NOT_ENTITLED`    | the store completes a purchase and the entitlement stays inactive             | `purchase` resolves `"failed"`                    |
| `"offerings"`           | `OFFERINGS_FAILED`         | loading offerings fails                                                       | `useOfferings().error`                            |
| `"trialEligibility"`    | `TRIAL_ELIGIBILITY_FAILED` | the iOS trial eligibility check fails; the offers still load                  | none                                              |
| `"restore"`             | `RESTORE_FAILED`           | restoring purchases fails                                                     | `restore` resolves `"failed"`                     |
| `"customerInfoUpdated"` | none                       | your `onCustomerInfoUpdated` throws                                           | none                                              |
| `"purchaseApproved"`    | none                       | your `onPurchaseApproved` throws                                              | none                                              |
| `"trackEvent"`          | none                       | your `onTrackEvent` throws                                                    | none                                              |

A throw from one of your own callbacks is not a store failure. The Package settles the store's
answer first, writes its state, and then calls your callback: a purchase that went through still
resolves `"purchased"`, and a restore that found the purchase still resolves `"restored"`. The throw reaches
`onError` under the callback's name without `on`, in lower camel case. A throw from `onError` itself
is rethrown on a later task, where React Native's global handler, and Sentry with it, receives it.
So is a throw from your callback when you passed no `onError`: the Package never drops it. The
handler treats a rethrow as fatal, and in a release build it ends the app once Sentry has sent the
event, so pass `onError` in production.

Each operation is reported, shown or let pass. `shouldReportPaymentsError(cause, { operation,
isConfigured })` holds this policy, so the app's `onError` passes each failure through it:

Setup's `reportPayments` shows the call, with `isConfigured` set right after `Purchases.configure`.

- Report `"purchase"` and `"restore"` with `cause`, the SDK's own error.
- Show `"offerings"` and `"customerInfo"` that fail offline, with the SDK's `NETWORK_ERROR` or
  `OFFLINE_CONNECTION_ERROR`, rather than report them. `useOfferings().error`, or `isLate` for a
  load that hangs, drives a retry that calls `refetch()`; `usePayments().customerInfoError` says the
  entitlement is unknown. Report one that fails with any other code, such as a revoked key.
- Let `"trialEligibility"` pass: the offers load, each without a trial.
- `"init"` means the app rendered the provider before it configured RevenueCat, or skipped
  `Purchases.configure` for a missing key or a Test Store key in a Release build. `refetch()`
  loads nothing then: hide the purchase, or say it is unavailable. Report it once the app
  configured RevenueCat; without a key, the failure is the app's choice.
- Report a throw from the app's own callback, named after it.

The app's own `Operation` union lists each operation it reports. A minor release may add an
operation while the Package is 0.x, and the policy's `switch` covers it in the same release.

The person sees a message from the outcome, not from `onError`, in the app's own copy: show an
alert for `"failed"` from `purchase` and `restore`, a waiting state for `"pending"`, and a notice for
`"nothingFound"`. A `"failed"` purchase may have been charged, such as when the store completed it
and the entitlement stayed inactive, so its alert points to Restore rather than promising no charge.
A purchase the person cancels resolves `"cancelled"`, and `"busy"` needs no message.

## Testing

`@byarcadia-app/payments/testing` gives a test the `purchases` a `PaymentsProvider` takes.
`createFakePurchases()` returns a fresh one on every call, so a paywall screen renders on Node
without the native module and without `vi.mock`. It imports no test runner. The app swaps `react-native` itself, as any React Native test on Node does.
A test creates a fake, gives it its answers and hands it to the provider:

```tsx
import {
  createFakePurchases,
  customerInfo,
  entitlement,
  purchaseResult,
  standardOfferings,
} from "@byarcadia-app/payments/testing";

it("unlocks Pro after the annual purchase", async () => {
  const purchases = createFakePurchases({ offerings: standardOfferings() });
  purchases.purchasePackage = (pkg) =>
    Promise.resolve(purchaseResult(customerInfo([entitlement()]), pkg));

  render(
    <PaymentsProvider purchases={purchases} entitlementName="Pro">
      <Paywall />
    </PaymentsProvider>,
  );
  // …
});
```

A fake is a fresh install on a configured SDK: `isConfigured` resolves `true`, `getCustomerInfo` a
person who owns nothing, and the eligibility check `{}`. `getOfferings`, `purchasePackage` and
`restorePurchases` reject, naming themselves, until the test answers them: assign the method, or
spy with the runner, as in `vi.spyOn(purchases, "getOfferings").mockResolvedValue(standardOfferings())`.
The optional `state` argument changes where it starts: `customerInfo`, `isConfigured` and
`offerings`. Each fake holds its own listeners, so two providers in one test read two fakes in two
states. `purchases.emitCustomerInfo(info)` does what the native SDK does when RevenueCat reports new
customer info, such as a renewal, and `purchases.listenerCount()` says how many listeners the fake
holds.

The fake implements `PaymentsPurchases`: the calls the Package makes and the enums it reads. Any
other SDK method is `undefined` on it, and it has no `configure` or `setLogLevel`: the app configures
the real SDK at its root, outside the provider. The module also exports the SDK's enums
`INTRO_ELIGIBILITY_STATUS` whole, `PURCHASES_ERROR_CODE` with `PURCHASE_CANCELLED_ERROR`,
`STORE_PROBLEM_ERROR`, `NETWORK_ERROR`, `PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR`,
`PAYMENT_PENDING_ERROR` and `OFFLINE_CONNECTION_ERROR`, and
`PACKAGE_TYPE` with `ANNUAL`, `MONTHLY` and `LIFETIME`.

| fixture                                                  | builds                                                                                               |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `entitlement(overrides?)`                                | an active, renewing `ENTITLEMENT` (`"Pro"`) bought on the annual plan                                |
| `lifetimeEntitlement`                                    | an active `ENTITLEMENT` with no end date that does not renew, bought as a Lifetime unlock            |
| `customerInfo(active?, managementURL?)`                  | a person who owns the `active` entitlements; none is a fresh install                                 |
| `annualPackage()`, `monthlyPackage()`, `rescuePackage()` | the plans at 99,99 zł with a free week, 14,99 zł, and the rescue at 69,99 zł                         |
| `lifetimePackage()`, `rescueLifetimePackage()`           | Lifetime unlocks, Non-Consumable products with no subscription period, at 299,99 zł and at 199,99 zł |
| `offering(id, packages)`, `offerings(...list)`           | the answer to `getOfferings`; the first offering is `current`                                        |
| `standardOfferings({ lifetime?, rescueLifetime? })`      | `default` with annual and monthly, and `rescue`; each with the Lifetime package given                |
| `purchaseResult(info, pkg)`                              | the answer to `purchasePackage`                                                                      |
| `purchasesError(code)`                                   | what the SDK throws for `code`; `PURCHASE_CANCELLED_ERROR` is a cancel                               |
| `eligibility(productId, status)`                         | the eligibility answer for one product                                                               |
| `freeWeek`, `discountedFirstMonth`                       | intro prices: a free trial, and a paid first month                                                   |

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-payments/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
which errors to report and which to show, tests over the `./testing` fake, and the migration between
versions, for the version installed. Link it into the app's `.agents/skills/` and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

It replaces `@byarcadia-app/plutus@0.2.0`, ships ESM only, and names each `Plutus*` export
`Payments*`. `willRenew`, `customerInfoError`, `devOverride`, the purchase flow, the paywall guard and
`isTestStoreKeyInRelease` come from Grateful Me: `byarcadia-app/grateful-me-app-v2` at `7093192f`.

## License

MIT
