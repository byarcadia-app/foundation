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

## Exports

<!-- oxfmt-ignore -->
| export | what it does | docs |
| --- | --- | --- |
| `PaymentsProvider` | Tracks the entitlement over the app's SDK. | [prov] |
| `usePayments` | Reads the entitlement's state. | [prov] |
| `isTestStoreKeyInRelease` | Tells a Test Store key in a Release build. | [prov] |
| `useOfferings` | Loads the plans and their prices. | [pay] |
| `usePaywall` | Drives the main and the rescue paywall. | [pay] |
| `usePurchaseFlow` | Purchases and restores. | [pay] |
| `shouldReportPaymentsError` | Says which failures the app reports. | [err] |
| `createFakePurchases` | Fakes `purchases` for a test. | [test] |
| `entitlement` | Builds an active entitlement. | [test] |
| `lifetimeEntitlement` | Holds a Lifetime entitlement. | [test] |
| `ENTITLEMENT` | Names the fixtures' entitlement. | [test] |
| `customerInfo` | Builds a person's customer info. | [test] |
| `annualPackage` | Builds the annual plan. | [test] |
| `monthlyPackage` | Builds the monthly plan. | [test] |
| `rescuePackage` | Builds the rescue plan. | [test] |
| `lifetimePackage` | Builds a Lifetime unlock. | [test] |
| `rescueLifetimePackage` | Builds the rescue Lifetime unlock. | [test] |
| `offering` | Builds one offering. | [test] |
| `offerings` | Builds the answer to `getOfferings`. | [test] |
| `standardOfferings` | Builds both standard offerings. | [test] |
| `purchaseResult` | Builds a purchase's answer. | [test] |
| `purchasesError` | Builds what the SDK throws. | [test] |
| `eligibility` | Builds a trial eligibility answer. | [test] |
| `freeWeek` | Holds a free trial intro price. | [test] |
| `discountedFirstMonth` | Holds a paid first month. | [test] |
| `INTRO_ELIGIBILITY_STATUS` | Holds the SDK's eligibility enum. | [test] |
| `PURCHASES_ERROR_CODE` | Holds the SDK's error codes. | [test] |
| `PACKAGE_TYPE` | Holds the SDK's package types. | [test] |

[prov]: skills/byarcadia-app-payments/references/provider.md
[pay]: skills/byarcadia-app-payments/references/paywall.md
[err]: #errors
[test]: skills/byarcadia-app-payments/references/testing.md

On iOS, [Store setup](skills/byarcadia-app-payments/references/store-setup.md) creates the products and offerings the hooks read.
[Events](skills/byarcadia-app-payments/references/events.md) lists what `onTrackEvent` receives, and
[A Lifetime unlock](skills/byarcadia-app-payments/references/lifetime.md) sells a one-time purchase.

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

## Testing

`@byarcadia-app/payments/testing` gives a test the `purchases` a `PaymentsProvider` takes, with
fixtures for its answers, so a paywall renders on Node. [Testing](skills/byarcadia-app-payments/references/testing.md) shows the
setup.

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
