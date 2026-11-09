# @byarcadia-app/payments

## 0.6.0

### Minor Changes

- 5e402ab: **Breaking:** `callbacks.onError` takes `(cause, { operation })`, the shape of `error-reporting`'s `captureException`, in place of a `PaymentsError`. `operation` is `"init"`, `"customerInfo"`, `"purchase"`, `"offerings"`, `"trialEligibility"` or `"restore"`, exported as `PaymentsOperation`. `PaymentsError` and `PaymentsErrorCode` stay for the state `usePayments()` and `useOfferings()` hold. The `package` a failed purchase tried to buy no longer reaches `onError`; `purchasePackage(pack)` has it at the call site.

  ```diff
  - callbacks={{ onError: (error) => report(error.code, error.cause) }}
  + callbacks={{ onError: captureException }}
  ```

- 1fbefca: **Breaking:** the Package covers the purchase flow an app runs, and nothing more. One `usePaywall`
  drives both paywalls through `variant`, the strings and the `errors` factory are gone, and
  `usePayments()` returns only the entitlement and the two store actions.

  ```diff
  - const main = usePaywall({ monthlyOffer, annualOffer });
  - const rescue = useRescuePaywall({ rescueOffer });
  + const main = usePaywall({ variant: "main", monthlyOffer, annualOffer });
  + const rescue = usePaywall({ variant: "rescue", rescueOffer });
  ```

  - `useRescuePaywall` is removed; use `usePaywall` with `variant: "rescue"`. The rescue variant returns
    no `subscriptionType` and no `handleSubscriptionTypeChange`, and its `onPurchaseSuccess` takes no
    argument.
  - The provider's `translations` prop, `usePayments().translations` and the `PaymentsTranslations`
    type are removed. Show the app's own copy in `onPurchaseFailed` and `onRestoreFailed`.
  - The `errors` factory is no longer exported. `PaymentsError` and `PaymentsErrorCode` stay.
  - `usePayments()` no longer returns `onTrackEvent`, `onError` or `offeringsConfig`.
  - `./testing` no longer exports `LOG_LEVEL`, and its `PURCHASES_ERROR_CODE` no longer holds
    `PURCHASE_NOT_ALLOWED_ERROR`. `purchasesError(code)` gives a generic message and readable code.
  - `packages/payments/docs/` is folded into the README, which now holds the store setup, the
    provider's start-up and each hook's options and fields.

- cb69286: **Breaking:** the exported types are `type` aliases in place of `interface`s, so declaration merging no longer extends them. `monthlyOffer`, `annualOffer` and `rescueOffer` of `usePaywall` take `undefined` where they are given, such as the value `useOfferings` returns.

## 0.5.2

### Patch Changes

- 6689376: The `./testing` fake's `PURCHASES_ERROR_CODE` holds `NETWORK_ERROR`,
  `PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR` and `PURCHASE_NOT_ALLOWED_ERROR` beside
  `PURCHASE_CANCELLED_ERROR` and `STORE_PROBLEM_ERROR`, each with the SDK's value. `purchasesError(code)`
  gives each of the five the message and readable code the iOS SDK gives it, so an app's tests can
  throw each failure a purchase or a restore reports. The agent skill carries the README's Testing
  section.

## 0.5.1

### Patch Changes

- 2fe5e0c: The `react-native-purchases` peer stays `^10.0.0`, the major the Package is tested on. On iOS,
  11.0.0 needs the `PurchasesHybridCommon` 20.1.0 pod, which CocoaPods does not serve yet, so an app
  on Expo SDK 57 builds on 10.

## 0.5.0

### Minor Changes

- a025f9b: **Breaking:** each event fits an analytics registry as it arrives. The rescue paywall's purchase
  events carry `type: "rescue"`, as the main paywall's carry the plan. A restore event's `source` is
  `"paywall"`, `"rescue_paywall"` or a source of the app's own union, which `useRestore`,
  `PaymentsEvent`, `PaymentsEventMap`, `PaymentsConfig` and `PaymentsProvider` take as a type
  parameter. A `useRestore` call names it, or TypeScript refuses its `source`. With
  `@byarcadia-app/analytics`, the registry's `type` lists `"rescue"`, its `source` lists the paywalls'
  two and the app's, and the handler passes each event to `track` with no guard.

  ```diff
  - paywall_purchase_package      { is_rescue_offer: true }
  + paywall_purchase_package      { type: "rescue", is_rescue_offer: true }

  + type RestoreSource = "settings";
  - useRestore({ source: "settings" });
  + useRestore<RestoreSource>({ source: "settings" });

  - function trackPayments(...[name, params]: PaymentsEvent): void {
  + function trackPayments(...[name, params]: PaymentsEvent<RestoreSource>): void {
  ```

## 0.4.0

### Minor Changes

- 5da5c83: `@byarcadia-app/payments/testing` stands in for `react-native-purchases` in a Consumer App's tests:
  a fake SDK that imports no test runner, and fixtures for customer info, offerings, purchases and
  errors. A paywall screen renders over it without the native module and without `vi.mock`; the
  README's Testing section shows the Vitest config.

### Patch Changes

- c49ebe4: The tarball ships an agent skill, `skills/byarcadia-app-payments/`, and `CHANGELOG.md`. The skill
  tells a Consumer App's coding agent how to set the Package up in an Expo Router app, which errors to
  report and which to show, and how to migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync`
  links it into the app's agent skills.

## 0.3.0

### Minor Changes

- d92b1a2: **Breaking:** the app configures RevenueCat, and `PaymentsProvider` takes no `apiKey` or `logLevel`.
  The provider awaits `Purchases.isConfigured()` and reports `INIT_FAILED` when it renders before the
  app's `Purchases.configure` call, so configure at module scope in the app's root.
  `isTestStoreKeyInRelease` tells the app to skip a Test Store key in a Release build, where
  RevenueCat aborts.

  ```diff
  + import { isTestStoreKeyInRelease } from "@byarcadia-app/payments";
  + import Purchases, { LOG_LEVEL } from "react-native-purchases";
  +
  + if (isTestStoreKeyInRelease(apiKey)) {
  +   report(new Error("A Test Store key in a Release build"));
  + } else if (apiKey) {
  +   void Purchases.setLogLevel(LOG_LEVEL.ERROR);
  +   Purchases.configure({ apiKey });
  + }

  - <PaymentsProvider apiKey={apiKey} logLevel={LOG_LEVEL.ERROR} entitlementName="Pro">
  + <PaymentsProvider entitlementName="Pro">
  ```

- d92b1a2: `usePayments()` gives `willRenew` and `customerInfoError`, the start-up read's failure.
  `devOverride` stands in for the store's entitlement in a development build; a Release build ignores
  it. `useRestore` restores from any screen. A paywall runs one purchase or restore at a time, even
  when tapped twice in one frame.
- d92b1a2: **Breaking:** `onTrackEvent` takes the events `PaymentsEventMap` types, and every event carries
  params. A restore tracks `restore_*` events with its `source` in place of `paywall_restore_*`.
  `paywall_purchase_failed` names its plan as the other purchase events do, and the legal links say
  which paywall. A handler typed `(name: string, params?: PaymentsEventParams) => void` still fits;
  an app's dashboards move to the new names.

  ```diff
  - paywall_restore_purchases
  - paywall_restore_purchases_success
  - paywall_restore_failed
  + restore_purchases            { source: "paywall" | "rescue_paywall" | <useRestore's source> }
  + restore_purchases_success    { source }
  + restore_failed               { source }

  - paywall_purchase_failed
  + paywall_purchase_failed      { type, is_rescue_offer: false } | { is_rescue_offer: true }
  - paywall_terms_pressed
  + paywall_terms_pressed        { is_rescue_offer }
  - paywall_privacy_pressed
  + paywall_privacy_pressed      { is_rescue_offer }
  ```

## 0.2.0

### Minor Changes

- bd57c1c: `onTrackEvent` receives its params as `PaymentsEventParams`, a record of string, number or boolean
  values, which the Package exports. A handler typed with `Record<string, unknown>` fits it; a call to
  the context's `onTrackEvent` passes only values of those three types.

### Patch Changes

- 2dbaa14: The `react` and `react-native-purchases` peers accept their tested majors only, `^19.0.0` and
  `^10.0.0`, so a new major of either asks for a release of the Package first.

## 0.1.0

### Minor Changes

- First release. It replaces `@byarcadia-app/plutus@0.2.0` with the same behaviour, ships ESM only,
  and renames each `Plutus*` export to `Payments*`.
