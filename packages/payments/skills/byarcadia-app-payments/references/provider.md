# The provider and the entitlement

Part of the `byarcadia-app-payments` skill. Read it to render `PaymentsProvider`, to gate a feature, to read the entitlement, or to handle a start-up that fails.

## Contents

- [PaymentsProvider](#paymentsprovider): its props and callbacks
  - [Start-up](#start-up)
  - [Customer info](#customer-info)
  - [A purchase that waits for approval](#a-purchase-that-waits-for-approval)
  - [devOverride](#devoverride)
  - [A Test Store key in a Release build](#a-test-store-key-in-a-release-build)
- [usePayments](#usepayments): the entitlement's state
  - [A gated feature](#a-gated-feature)

## PaymentsProvider

| prop                     | type                                                                | default                                    |
| ------------------------ | ------------------------------------------------------------------- | ------------------------------------------ |
| `entitlementName`        | `string`                                                            | required                                   |
| `offerings`              | `{ default?: string; rescue?: string }`                             | `{ default: "default", rescue: "rescue" }` |
| `devOverride`            | `boolean`                                                           | none: the store decides                    |
| `pendingPurchaseStorage` | `{ read, write }`, [see below](#a-purchase-that-waits-for-approval) | none: the wait lives in memory             |
| `callbacks`              | see below                                                           | none                                       |

| callback                | called with                                                                            | when                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `onError`               | the `cause` and `{ operation }` ([Errors](../SKILL.md#errors))                         | each failure of the provider or a hook                                                                       |
| `onCustomerInfoUpdated` | `CustomerInfo` and the store's `{ isPro, isInTrial, expirationDate }`                  | each time customer info arrives: the start-up read, the SDK's listener, a purchase, a restore                |
| `onTrackEvent`          | an event name and its params, typed by `PaymentsEventMap` ([Events](events.md#events)) | each event a hook tracks                                                                                     |
| `onPurchaseApproved`    | nothing                                                                                | once, when the store has approved the purchase that waits ([see below](#a-purchase-that-waits-for-approval)) |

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
[Setup](../SKILL.md#setup) does: a parent's `useEffect` runs after the provider's own. On unmount the provider removes its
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
| `entitlementStatus`    | `"active"` with that entitlement, `"inactive"` without it           |
| `customerInfoError`    | `null`                                                              |

### A purchase that waits for approval

A purchase that resolves `"pending"` waits for someone else, such as a parent with Ask to Buy. The
approval often takes hours, so it mostly comes after the app was closed. Hand the provider a place to
keep the wait, and `onPurchaseApproved` runs at the next start. With `@byarcadia-app/storage` it is
one entry of the registry:

```ts
// src/infra/storage/index.ts
pendingPurchase: {
  key: "@my-app/pending-purchase",
  schema: z.object({ productIdentifier: z.string(), askedAt: z.number() }).nullable(),
  default: null,
},
```

```tsx
// src/providers/payments-provider.tsx
<PaymentsProvider
  purchases={Purchases}
  entitlementName="Pro"
  pendingPurchaseStorage={{
    read: () => getStored("pendingPurchase"),
    write: (purchase) => {
      setStored("pendingPurchase", purchase);
    },
  }}
  callbacks={{ onError: reportPayments, onPurchaseApproved: showApproved }}>
```

Without `pendingPurchaseStorage` the wait lives in memory, and the notice comes only while the app
stays open.

- **What counts as the approval.** Customer info names the product the person asked for, bought at
  most 7 days after the ask, and the entitlement is active. The entitlement alone is no approval: a
  subscriber who asks for a Lifetime unlock hears nothing before it is approved.
- **When the app opens late.** The 7 days are held against the purchase date, so an approval gives its
  notice whenever the app opens next.
- **A refusal** sends the app nothing. Its wait stays, and gives no notice for a purchase dated after
  the 7 days.
- **The end of the wait.** It ends with its approval. It ends with no notice when the person buys that
  product or a restore brings it, since the outcome answers them. A purchase or a restore of another
  product leaves it.
- **One wait.** A newer purchase that waits takes the place of the older one.

Two approvals give no notice, as their dates do not tell them from a renewal. One is for a
subscription that is active at the ask, or whose failed payment the store still retries. The other is
for a plan the person comes back to or changes to, when the app first opens after that plan has
renewed past the 7 days.

A throw from `read` or `write` reaches `onError` as `"purchaseApproved"`, and the wait goes on in
memory. An end that `write` could not store gives the notice again after a restart.

### devOverride

In a development build, where `__DEV__` is `true`, `devOverride` stands in for the store. `isPro`
takes its value, `entitlementStatus` is `"active"` or `"inactive"` to match from the first render,
`isCustomerInfoLoaded` is `true`, `isInTrial` and `isLifetime` are `false`, and
`expirationDate` and `willRenew` are `null`. `undefined` leaves the store to decide. The provider still reads customer
info. A Release build ignores the prop, so an override the app stored never grants Pro there.

### A Test Store key in a Release build

`isTestStoreKeyInRelease(apiKey)` is `true` for a RevenueCat Test Store key (`test_…`) in a Release
build, where RevenueCat aborts the app it configures with one. Skip `Purchases.configure` then: the
provider reports `INIT_FAILED`, `useOfferings` stops loading with that error and the paywall gets no
offers, but the app launches.

## usePayments

Every hook of the Package must be used inside `PaymentsProvider`.

| field                  | meaning                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `entitlementStatus`    | what the Package knows of the entitlement: [A gated feature](#a-gated-feature)          |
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
[`usePurchaseFlow`](paywall.md#usepurchaseflow).

### A gated feature

Gate on `entitlementStatus`, an `EntitlementStatus`. It tells a person who has not bought from one the
Package does not know yet. Where the screen cannot show the feature, it shows a Screen State of the
`byarcadia-app-design` skill:

| value        | when                                                                                     | the screen shows                                                              |
| ------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `"loading"`  | the start-up read has not answered yet                                                   | loading: no lock, no price and no paywall                                     |
| `"active"`   | RevenueCat holds the entitlement for this person                                         | the feature                                                                   |
| `"inactive"` | RevenueCat answered without it: the person has not bought, or what they bought has ended | locked, with the way to the paywall and to Restore                            |
| `"unknown"`  | the start-up read failed, or RevenueCat never started                                    | failed: the app could not check the purchase, never that they have not bought |

```tsx
// src/modules/floorplan/floorplan-screen.tsx
import { usePayments } from "@byarcadia-app/payments";

import { FloorplanEditor } from "./floorplan-editor";
import { FloorplanLoading } from "./floorplan-loading";
import { FloorplanLocked } from "./floorplan-locked";
import { PurchaseNotChecked } from "./purchase-not-checked";

export function FloorplanScreen() {
  const { entitlementStatus } = usePayments();

  switch (entitlementStatus) {
    case "loading":
      return <FloorplanLoading />;
    case "active":
      return <FloorplanEditor />;
    case "inactive":
      return <FloorplanLocked />;
    case "unknown":
      return <PurchaseNotChecked />;
  }
}
```

- **Never gate on `isPro` alone.** It is `false` for `"loading"` and `"unknown"` too, so it locks out
  a person who paid, such as one offline on a fresh install.
- **After a failed read, offer Restore.** `customerInfoError` is set. Restore, from
  [`usePurchaseFlow`](paywall.md#usepurchaseflow), asks the store again, and customer info the SDK
  delivers later answers too: either one turns the status to `"active"` or `"inactive"`.
- **After a failed start, say that purchases are unavailable.** `initError` is set. The provider does
  not listen to the SDK then, and Restore fails while RevenueCat is not configured.
- **A locked screen leads to Restore too.** A person who bought on another phone may read
  `"inactive"` until Restore brings the purchase.
- **Gate the feature's screen, never the whole app.** The rest of the app needs no answer from the
  store.
