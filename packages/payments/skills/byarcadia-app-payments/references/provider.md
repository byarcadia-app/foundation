# The provider and the entitlement

Part of the `byarcadia-app-payments` skill. Read it to render `PaymentsProvider`, to read the entitlement, or to handle a start-up that fails.

## PaymentsProvider

| prop              | type                                    | default                                    |
| ----------------- | --------------------------------------- | ------------------------------------------ |
| `entitlementName` | `string`                                | required                                   |
| `offerings`       | `{ default?: string; rescue?: string }` | `{ default: "default", rescue: "rescue" }` |
| `devOverride`     | `boolean`                               | none: the store decides                    |
| `callbacks`       | see below                               | none                                       |

| callback                | called with                                                                            | when                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `onError`               | the `cause` and `{ operation }` ([Errors](../SKILL.md#errors))                         | each failure of the provider or a hook                                                           |
| `onCustomerInfoUpdated` | `CustomerInfo` and the store's `{ isPro, isInTrial, expirationDate }`                  | each time customer info arrives: the start-up read, the SDK's listener, a purchase, a restore    |
| `onTrackEvent`          | an event name and its params, typed by `PaymentsEventMap` ([Events](events.md#events)) | each event a hook tracks                                                                         |
| `onPurchaseApproved`    | nothing                                                                                | once, when customer info grants the entitlement while a purchase that resolved `"pending"` waits |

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

## usePayments

Every hook of the Package must be used inside `PaymentsProvider`.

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
[`usePurchaseFlow`](paywall.md#usepurchaseflow).

Customer info may never arrive: offline on a fresh install, the start-up read fails with
`CUSTOMER_INFO_FAILED`. So wait for `isCustomerInfoLoaded` where the entitlement decides what to
show, such as a screen for Pro, and never before the whole app renders.
