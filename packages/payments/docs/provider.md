# PaymentsProvider

`PaymentsProvider` reads the person's customer info once the app has configured RevenueCat. It
shares the entitlement and the store actions with every hook of the Package below it. It never
configures RevenueCat itself: the app does, at module scope in its root layout, as
[Setup](../README.md#setup) shows.

```tsx
import { PaymentsProvider } from "@byarcadia-app/payments";

<PaymentsProvider
  entitlementName="Pro"
  offerings={{ default: "default", rescue: "rescue" }}
  callbacks={{
    onError: (error) => report(error.code, error.cause),
    onCustomerInfoUpdated: (customerInfo, { isPro }) => analytics.setUserProperty("is_pro", isPro),
    onTrackEvent: trackPayments,
  }}
  translations={translations}>
  <Stack />
</PaymentsProvider>;
```

`trackPayments` is the app's handler, typed `PaymentsEvent<RestoreSource>` as
[Events](../README.md#events) shows. `RestoreSource` is the union of sources the app gives
`useRestore`, and the provider takes it from the handler. An inline handler names it on the
provider: `<PaymentsProvider<RestoreSource> …>`.

## Props

| prop              | type                                    | default                                    | meaning                                                                                          |
| ----------------- | --------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `entitlementName` | `string`                                | required                                   | the entitlement's identifier in RevenueCat, case-sensitive; `isPro` is `true` while it is active |
| `offerings`       | `{ default?: string; rescue?: string }` | `{ default: "default", rescue: "rescue" }` | the identifiers of the two offerings `useOfferings` reads                                        |
| `devOverride`     | `boolean`                               | none: the store decides                    | stands in for the store in a development build ([devOverride](#devoverride))                     |
| `callbacks`       | see [Callbacks](#callbacks)             | none                                       | where errors, customer info and events reach the app                                             |
| `translations`    | `Partial<PaymentsTranslations>`         | English strings                            | the strings of a failed purchase or restore ([Translations](translations.md))                    |
| `children`        | `ReactNode`                             | required                                   | every screen that calls a hook of the Package                                                    |

## Callbacks

| callback                | signature                                                                                                             | called                                                                                        |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `onError`               | `(error: PaymentsError) => void`                                                                                      | on each failure of the provider or a hook ([Errors](errors.md))                               |
| `onCustomerInfoUpdated` | `(customerInfo: CustomerInfo, state: { isPro: boolean; isInTrial: boolean; expirationDate: string \| null }) => void` | each time customer info arrives: the start-up read, the SDK's listener, a purchase, a restore |
| `onTrackEvent`          | `(...event: PaymentsEvent<RestoreSource>) => void`                                                                    | on each event a hook tracks, as `(name, params)` ([Events](../README.md#events))              |

`state` is what the store says, even while `devOverride` stands in for it.

The provider reads the latest callbacks at each call, so they may be passed inline: a new callbacks
object never starts the provider again. A new `entitlementName` takes effect with the next customer
info.

## Start-up

Once it mounts, the provider:

1. awaits `Purchases.isConfigured()`. When it resolves `false`, the provider reports `INIT_FAILED`,
   whose `cause` says to call `Purchases.configure` before rendering `PaymentsProvider`. When the
   check throws, `INIT_FAILED` carries what it threw. Either way `initError` holds the error,
   `isReady` stays `false`, and the provider goes no further.
2. listens for the SDK's customer info updates and sets `isReady`. `useOfferings` starts loading.
3. reads customer info with `Purchases.getCustomerInfo()`. When the listener delivers customer info
   first, the read's answer is dropped. A read that fails reports `CUSTOMER_INFO_FAILED`, and unless
   customer info arrived meanwhile, `customerInfoError` holds it until some does.

The provider checks once per mount. Rendered before the app's `Purchases.configure` call, it stays
failed until it mounts again. A parent's `useEffect` runs after the provider's own, so configure at
module scope. On unmount the provider removes its listener.

## Customer info

Each customer info that arrives sets these fields of `usePayments()`, then calls
`onCustomerInfoUpdated`:

| field                  | from the customer info                                              |
| ---------------------- | ------------------------------------------------------------------- |
| `isPro`                | the entitlement named `entitlementName` is in `entitlements.active` |
| `isInTrial`            | that entitlement's `periodType` is `TRIAL`                          |
| `expirationDate`       | that entitlement's `expirationDate`, or `null` without one          |
| `willRenew`            | that entitlement's `willRenew`, or `null` without the entitlement   |
| `managementURL`        | its `managementURL`                                                 |
| `isCustomerInfoLoaded` | `true`                                                              |
| `customerInfoError`    | `null`                                                              |

## devOverride

In a development build, where `__DEV__` is `true`, `devOverride` stands in for the store. `isPro`
takes its value, `isCustomerInfoLoaded` is `true`, `isInTrial` is `false`, and `expirationDate` and
`willRenew` are `null`. `undefined` leaves the store to decide. The provider still reads customer
info, and `onCustomerInfoUpdated` still gets the store's answer.

A Release build ignores the prop, so an override the app keeps in storage never grants Pro there.

## A Test Store key in a Release build

`isTestStoreKeyInRelease(apiKey)` returns `true` when `apiKey` starts with `test_` and `__DEV__` is
`false`. RevenueCat aborts a Release build configured with a Test Store key, so the app skips
`Purchases.configure` then, as [Setup](../README.md#setup) shows. The provider reports
`INIT_FAILED`, `useOfferings` stops loading with that error, and the app launches with no offers.
