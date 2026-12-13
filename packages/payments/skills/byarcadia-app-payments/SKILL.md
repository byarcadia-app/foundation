---
name: byarcadia-app-payments
description: "@byarcadia-app/payments: RevenueCat in-app purchases as hooks over the app's own configured SDK: one entitlement, offerings, a paywall and restore. Use when the app adds subscriptions, a Lifetime unlock, a paywall, a Pro entitlement or a restore button; when it turns a PaymentsError into a report or a message; when it tests a paywall or a restore; when it bumps @byarcadia-app/payments to a version with breaking changes; or when it moves off @byarcadia-app/plutus."
---

# @byarcadia-app/payments

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/payments`. Its README sections are copied from that version's README, here and in `references/`.

## When to reach for it

- The app sells a subscription through RevenueCat and gates features on one entitlement, such as
  `Pro`.
- Its paywall offers a monthly and an annual plan from one offering, and maybe a rescue offer: one
  discounted annual plan from a second offering.
- It sells a Lifetime unlock, a one-time purchase that grants the same entitlement with no end date,
  from either offering: see [`references/lifetime.md`](references/lifetime.md).
- It restores purchases from the paywall or from a settings screen.

Call `react-native-purchases` directly for anything else: consumables, which grant no entitlement,
a plan other than monthly, annual or a Lifetime unlock, `Purchases.logIn`, attributes or attribution
ids. The app owns the SDK, so every SDK call stays in reach.

An app on `@byarcadia-app/plutus` moves to this Package: see
[From @byarcadia-app/plutus](#from-byarcadia-appplutus).

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - the root layout, `src/app/_layout.tsx` or `app/_layout.tsx`, and the providers it renders;
   - `package.json`, for `@byarcadia-app/payments`, `@byarcadia-app/plutus` and
     `react-native-purchases`;
   - the `.env*` files, and `eas.json` when the app builds with EAS.
2. Install with pnpm, as the Install section below shows. `react-native-purchases` is a native module,
   so the development build needs a rebuild before it runs.
3. Configure RevenueCat at module scope in the root layout. RevenueCat's own sample configures in a
   `useEffect`, which runs too late here: see `PaymentsProvider` below. RevenueCat gives each store
   its own public key; an app on both stores picks one by `Platform.OS`.
4. Render `PaymentsProvider` around every screen that calls a hook of the Package. A callback that
   needs a context, such as an analytics hook, needs its provider above `PaymentsProvider`.
5. Ask the owner for what only the RevenueCat dashboard knows:
   - `entitlementName`, case-sensitive;
   - the offering identifiers when they are not `default` and `rescue`.
6. Add the key to `.env.local` as `EXPO_PUBLIC_REVENUECAT_KEY=`, and the empty variable to
   `.env.example` when the app has one. An EAS build reads it from the EAS environment its build
   profile names in `eas.json`.
7. Wire `onTrackEvent` to the app's analytics through a handler typed by the app's `RestoreSource`
   union, as `references/events.md` shows, and give each `usePurchaseFlow` call the same union. With
   `@byarcadia-app/analytics`, the app's registry declares each event of the Events table with all
   of its props, or its allowlist drops them: the purchase events' `type` as a `oneOf` of
   `"monthly"`, `"annual"`, `"lifetime"`, `"rescue"` and `"rescue_lifetime"`, and the restore events'
   `source` as a `oneOf` of
   `"paywall"`, `"rescue_paywall"` and each source of `RestoreSource`. The handler then passes each
   event to `track` as it arrives, one `case` per event.
8. Run the app's type check, then the app: `usePayments().isReady` turns `true` once the provider
   listens to RevenueCat.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/payments react-native-purchases
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency          | version |
| ------------------------ | ------- |
| `react`                  | ^19.0.0 |
| `react-native`           | >= 0.88 |
| `react-native-purchases` | ^10.0.0 |

<!-- /README.md#peers -->

<!-- README.md#setup -->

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

<!-- /README.md#setup -->

<!-- README.md#paymentsprovider -->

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

<!-- /README.md#paymentsprovider -->

## Turn errors into messages

Pass `onError` through `shouldReportPaymentsError`, as the Setup's `reportPayments` does. With
`@byarcadia-app/error-reporting`, the app's `Operation` union lists each operation it reports, such
as `"payments.purchase"` and `"payments.restore"`, as [ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)
says. [Errors](#errors) decides per operation whether the app reports it, shows it or lets it pass,
and which message the person sees: the app's own copy, from its i18n strings, as the Package ships
no strings.

<!-- README.md#errors -->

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

<!-- /README.md#errors -->

## References

- [`references/events.md`](references/events.md): open it when the app sends a purchase, restore or paywall event to its analytics.
- [`references/lifetime.md`](references/lifetime.md): open it when the app sells a Lifetime unlock, in the store or on a paywall.
- [`references/testing.md`](references/testing.md): open it when the app tests a paywall, a purchase or a restore.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/payments/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/payments@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Rename each tracked event the changelog renames in the app's analytics registry and its
   dashboards.
6. Run the app's type check and tests, then the app.

### Ask to Buy in 0.9.0

0.9.0 resolves a purchase the store holds for approval as `"pending"`, where 0.8.0 resolved
`"failed"` and reported it:

1. Give each `switch` over `PurchaseOutcome` a `"pending"` case that shows a waiting state, never a
   failure.
2. With `@byarcadia-app/analytics`, declare `paywall_purchase_pending` in the registry with the
   props of `paywall_purchase_package`, and add its `case` to the `onTrackEvent` handler.
3. Pass `onPurchaseApproved` to tell the person when the approval arrives, such as a toast.
4. Replace a hand-written `switch` over `operation` in `onError` with `shouldReportPaymentsError`,
   and add `"purchaseApproved"` where the app's `Operation` union names the Package's operations.
5. A paywall that shows "offline" after a timer of its own passes `lateAfterMs` to `useOfferings`
   and reads `isLate`.
6. A test double that implements `PaymentsPurchases` by hand adds `PAYMENT_PENDING_ERROR: "20"` to
   its `PURCHASES_ERROR_CODE`.

### The Lifetime plans of 0.8.0

0.8.0 sells a Lifetime unlock and widens two unions for it: the plan `usePurchaseFlow().purchase`
takes, and the `type` of the purchase events in `PaymentsEventMap`. An app that sells no Lifetime
unlock still takes these steps:

1. With `@byarcadia-app/analytics`, add `"lifetime"` and `"rescue_lifetime"` to the `oneOf` of
   `type` in each `paywall_purchase_*` event of the registry. Its allowlist drops a value it does not
   list, and the type check fails where the handler passes a purchase event to `track`.
2. Give a `switch` over a purchase event's `type` a case for each, or a `default`.
3. A test double that implements `PaymentsPurchases` by hand, in place of `createFakePurchases`,
   adds `LIFETIME: "LIFETIME"` to its `PACKAGE_TYPE`.

`"rescue"` keeps meaning the rescue offering's annual plan, and `paywall_subscription_type_changed`
keeps `"monthly" | "annual"`, so dashboards hold. `usePayments().expirationDate` is `null` with
`isPro` `true` for a lifetime buyer: read `isLifetime` there.

### From @byarcadia-app/plutus

`@byarcadia-app/payments@0.1.0` is `@byarcadia-app/plutus@0.2.0` with each `Plutus*` export renamed:

| `@byarcadia-app/plutus` | `@byarcadia-app/payments` |
| ----------------------- | ------------------------- |
| `PlutusProvider`        | `PaymentsProvider`        |
| `usePlutus`             | `usePayments`             |
| `PlutusError`           | `PaymentsError`           |
| `PlutusErrorCode`       | `PaymentsErrorCode`       |
| `PlutusConfig`          | `PaymentsConfig`          |

`useOfferings` and `usePaywall` keep their names.

1. `pnpm remove @byarcadia-app/plutus`, then `pnpm add @byarcadia-app/payments`.
2. Rename the imports and their uses by the table.
3. Follow the changelog from 0.1.0 up, as above: 0.3.0 moves `apiKey` and `logLevel` out of the
   provider into the app's own `Purchases.configure` call, and renames the restore events.

<!-- README.md#hooks -->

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

<!-- /README.md#hooks -->
