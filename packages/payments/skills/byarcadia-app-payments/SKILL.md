---
name: byarcadia-app-payments
description: "@byarcadia-app/payments: RevenueCat in-app purchases as hooks over the app's own configured SDK: one entitlement, offerings, a paywall and restore. Use when the app adds subscriptions, a Lifetime unlock, a paywall, a Pro entitlement or a restore button; when it turns a PaymentsError into a report or a message; when it tests a paywall or a restore; when it bumps @byarcadia-app/payments to a version with breaking changes; or when it moves off @byarcadia-app/plutus."
---

# @byarcadia-app/payments

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/payments`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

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
3. Configure RevenueCat in `src/infra/payments/`, the one folder that imports its SDK, and call that at
   module scope in the root layout. RevenueCat's own sample configures in a
   `useEffect`, which runs too late here: see [Start-up](references/provider.md#start-up). RevenueCat gives each store
   its own public key; an app on both stores picks one by `Platform.OS`.
4. Render `PaymentsProvider` around every screen that calls a hook of the Package. A callback that
   needs a context, such as an analytics hook, needs its provider above `PaymentsProvider`.
5. Ask the owner for what only the RevenueCat dashboard knows, set up as
   [`references/store-setup.md`](references/store-setup.md) says:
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
8. Give the provider `pendingPurchaseStorage`, an entry of the app's storage, and `onPurchaseApproved`,
   which tells the person that a parent approved their purchase. Without the storage the notice comes
   only while the app stays open: see
   [A purchase that waits for approval](references/provider.md#a-purchase-that-waits-for-approval).
9. Run the app's type check, then the app: `usePayments().isReady` turns `true` once the provider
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

The app installs RevenueCat, configures it once at module scope in its root layout, and hands it
to `PaymentsProvider` as `purchases`. The Package never configures the SDK: its `PaymentsPurchases`
type leaves out `configure` and `setLogLevel`, and it imports only types from
`react-native-purchases`.

```ts
// src/infra/payments/index.ts
import {
  isTestStoreKeyInRelease,
  type PaymentsOperation,
  shouldReportPaymentsError,
} from "@byarcadia-app/payments";
import Purchases, { LOG_LEVEL } from "react-native-purchases";

import { env } from "@/config"; // reads EXPO_PUBLIC_REVENUECAT_KEY
import { captureException, reportRejection } from "@/infra/error-reporting";

let isConfigured = false;

export function configurePayments() {
  const apiKey = env.revenueCatKey;

  // RevenueCat aborts a Release build configured with a Test Store key.
  if (isTestStoreKeyInRelease(apiKey)) {
    captureException(new Error("A Test Store key in a Release build"), {
      operation: "payments.configure",
    });
  } else if (apiKey) {
    Purchases.setLogLevel(LOG_LEVEL.ERROR).catch(reportRejection("payments.configure"));
    Purchases.configure({ apiKey });
    isConfigured = true;
  }
}

export function reportPayments(cause: unknown, { operation }: { operation: PaymentsOperation }) {
  if (shouldReportPaymentsError(cause, { operation, isConfigured })) {
    captureException(cause, { operation: `payments.${operation}` });
  }
}

export { Purchases as purchases };
```

```tsx
// src/app/_layout.tsx
import { PaymentsProvider } from "@byarcadia-app/payments";
import { Stack } from "expo-router";

import { configurePayments, purchases, reportPayments } from "@/infra/payments";

configurePayments();

export default function RootLayout() {
  return (
    <PaymentsProvider
      purchases={purchases}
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

`trackPayments` is the app's analytics handler, as `references/events.md` shows. Read the
entitlement on any screen below it:

```tsx
import { usePayments } from "@byarcadia-app/payments";

const { entitlementStatus, expirationDate } = usePayments();
```

Lock a feature on `"inactive"` alone. `"loading"` and `"unknown"` say that the Package does not know
yet, or could not find out, whether the person has bought: `references/provider.md` of the Package
skill shows what a gated screen draws for each.

`references/store-setup.md` of the Package skill covers the store and the dashboard.

<!-- /README.md#setup -->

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
| `"purchaseApproved"`    | none                       | your `onPurchaseApproved` or `pendingPurchaseStorage` throws                  | none                                              |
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

- [`references/store-setup.md`](references/store-setup.md): open it when the app's products, offerings or entitlement are not set up in RevenueCat and App Store Connect.
- [`references/provider.md`](references/provider.md): open it when the app renders `PaymentsProvider`, gates a feature, reads the entitlement or handles a start-up that fails.
- [`references/paywall.md`](references/paywall.md): open it when the app loads offerings, builds a paywall, or purchases or restores.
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

### Approvals after a restart in 0.11.0

0.11.0 tells an approval by the product the person asked for, where 0.10.1 took the next entitlement
for it. No export breaks, and two steps are left to the app:

1. Pass `pendingPurchaseStorage`, as
   [A purchase that waits for approval](references/provider.md#a-purchase-that-waits-for-approval)
   shows. Without it an approval that comes after the app closed gives no notice, as in 0.10.1.
2. Date the purchase in a test that emits an approval, as
   [An approval](references/testing.md#an-approval) shows: the fixtures are bought on 1 September 2026.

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

The export docs sit in the Topic files, not in the README: what a link or a note places there,
under an export's name, is in the Topic file above that covers it, or in Setup or Errors.
