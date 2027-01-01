# @byarcadia-app/payments

## 0.12.1

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.12.0

### Minor Changes

- 87e7b45: `usePayments()` says in one field whether the person has bought. `entitlementStatus` is `"active"` or `"inactive"` once customer info has arrived, `"loading"` until then, and `"unknown"` when the start-up read failed or RevenueCat never started. Only `"inactive"` locks a feature: a person who paid and opens a fresh install offline gets `"unknown"`, where `isPro` alone reads as not bought. After a failed read, Restore or customer info that arrives later still answers. Nothing breaks: every present field stays, and `EntitlementStatus` is the type.

  An app that joins the three fields by hand drops them for a `switch`:

  ```diff
  - const { isPro, isCustomerInfoLoaded, customerInfoError, initError } = usePayments();
  + const { entitlementStatus } = usePayments();
  ```

  "A gated feature" in `references/provider.md` of the Package skill shows what the screen draws for each value.

## 0.11.0

### Minor Changes

- 5b54247: `onPurchaseApproved` runs for a purchase approved after the app was closed, once the app gives `PaymentsProvider` a place to keep the purchase that waits. With `@byarcadia-app/storage` it is one entry:

  ```ts
  pendingPurchase: {
    key: "@my-app/pending-purchase",
    schema: z.object({ productIdentifier: z.string(), askedAt: z.number() }).nullable(),
    default: null,
  },
  ```

  ```tsx
  <PaymentsProvider
    pendingPurchaseStorage={{
      read: () => getStored("pendingPurchase"),
      write: (purchase) => {
        setStored("pendingPurchase", purchase);
      },
    }}
  ```

  Without it the notice comes only while the app stays open, as in 0.10.1. `PendingPurchase` and `PendingPurchaseStorage` are its types. A throw from the storage reaches `onError` as `"purchaseApproved"`.

  The approval goes by the product the person asked for, bought at most 7 days after the ask, and not by the entitlement alone: a subscriber who asks for a Lifetime unlock gets no notice before it is approved. A purchase of that product, or a restore that brings it, ends the wait with no notice, also when the SDK reports it before the action resolves.

  No export breaks. A test that emits an approval from the fixtures must date its purchase, since they are bought on 1 September 2026: `customerInfo([{ ...lifetimeEntitlement, latestPurchaseDate: new Date().toISOString() }])`. `customerInfo()` of `./testing` now carries the purchase dates of its entitlements.

## 0.10.1

### Patch Changes

- 0b7e688: `useOfferings` gives an exact saving its whole number: from 4 to 3.2, `annualDiscountPercentage`, `rescueOffsetDiscountPercentage` and `rescueLifetimeDiscountPercentage` are 20, where 0.10.0 gives 19. A saving of 19.9% stays 19. An app that shows an offer from a least saving, such as 20%, shows it for prices that save exactly that. Nothing breaks: no export changes.
- 0b7e688: `onPurchaseApproved` runs for an Ask to Buy approval that comes after a restore found nothing, or after another purchase completed without the entitlement. In 0.10.0 either one drops the wait: the approval turns `isPro` true and the callback stays silent. A restore or a purchase that grants the entitlement first still answers the person, with no callback. Nothing breaks: no export changes.

## 0.10.0

### Minor Changes

- cc9466d: **Breaking:** `usePaywall` requires `termsUrl` and `privacyUrl`, on the main and the rescue paywall. Apple wants both links in an app that sells a subscription, and without a URL the button opened nothing.

  ```diff
  - usePaywall({ variant: "rescue", rescueOffer });
  + usePaywall({ variant: "rescue", rescueOffer, termsUrl, privacyUrl });
  ```

## 0.9.3

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.

## 0.9.2

### Patch Changes

- ac4b2e6: The `byarcadia-app-payments` skill says that RevenueCat's Test Store has products of its own, to
  create and attach to the same packages, so a development build finds each offer. Nothing breaks: no
  code changes.

## 0.9.1

### Patch Changes

- 004169e: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-payments/references/`. The README is the entry page: its Exports table links each export to its docs.
- 7db6026: The type declarations list the same exports in a new order, and a shared declaration chunk can carry a new name. No API changes.

## 0.9.0

### Minor Changes

- f478fcb: **Breaking:** `PurchaseOutcome` gains `"pending"`: a purchase the store holds for approval, such as Ask to Buy, resolves `"pending"` in place of `"failed"`, tracks `paywall_purchase_pending` and reaches `onError` no more. A `switch` over `PurchaseOutcome` adds its case.

  ```diff
    switch (await purchase(lifetimeOffer, "lifetime")) {
      case "purchased":
        return close();
  +   case "pending":
  +     return showWaitingForApproval();
      case "failed":
        return showFailure();
  ```

  `callbacks.onPurchaseApproved` is called once, when customer info grants the entitlement while a purchase that resolved `"pending"` waits; a throw from it reaches `onError` as `"purchaseApproved"`. `shouldReportPaymentsError(cause, { operation, isConfigured })` holds the README's report policy, so an app passes its `onError` through it. `useOfferings({ lateAfterMs })` turns `isLate` true once a load has run that long, and a refetch counts again. The testing `PURCHASES_ERROR_CODE` adds `PAYMENT_PENDING_ERROR` and `OFFLINE_CONNECTION_ERROR`.

## 0.8.0

### Minor Changes

- a9939da: **Breaking:** the Package sells a Lifetime unlock, and the purchase events name it. `usePurchaseFlow().purchase` takes the plans `"lifetime"` and `"rescue_lifetime"`, and `PaymentsEventMap` widens the params of `paywall_purchase_package`, `paywall_purchase_success`, `paywall_purchase_cancelled` and `paywall_purchase_failed` with `{ type: "lifetime"; is_rescue_offer: false }` and `{ type: "rescue_lifetime"; is_rescue_offer: true }`. An app with an `@byarcadia-app/analytics` allowlist adds both values to the `oneOf` of each purchase event's `type`, or the allowlist drops their events:

  ```diff
    paywall_purchase_success: {
  -   type: { kind: "oneOf", values: ["monthly", "annual", "rescue"] },
  +   type: { kind: "oneOf", values: ["monthly", "annual", "lifetime", "rescue", "rescue_lifetime"] },
      is_rescue_offer: { kind: "boolean" },
    },
  ```

  `"rescue"` keeps meaning the rescue offering's annual plan, and `paywall_subscription_type_changed` keeps `"monthly" | "annual"`, so existing dashboards hold. `PaymentsPurchases.PACKAGE_TYPE` reads `LIFETIME` too: a test double written by hand adds it, and `createFakePurchases()` has it.

  - `useOfferings` returns `lifetimeOffer` and `rescueLifetimeOffer`, the `LIFETIME` packages of the default and the rescue offering, and `rescueLifetimeDiscountPercentage`, how much the second saves over the first by `product.price`. `rescueOffer` stays the rescue offering's annual package. The store is never asked about the trial of a Lifetime unlock.
  - `usePaywall({ variant: "rescue" })` takes either rescue package as `rescueOffer`, and tracks `"rescue"` or `"rescue_lifetime"` by its package type. `usePaywall({ variant: "main" })` keeps its monthly and annual switch: a paywall with a Lifetime card beside them buys it through `usePurchaseFlow`.
  - `usePayments().isLifetime` is `true` while the entitlement has no end date, and `false` under `devOverride`. `expirationDate` is `null` with `isPro` `true` for a lifetime buyer.
  - `./testing` exports `lifetimePackage()`, `rescueLifetimePackage()` and `lifetimeEntitlement`, and its `PACKAGE_TYPE` holds `LIFETIME`. `standardOfferings({ lifetime, rescueLifetime })` adds the Lifetime packages it is given, and `customerInfo()` lists an entitlement with no end date as a purchase that is no subscription.
  - The README's A Lifetime unlock section sets one up in App Store Connect and RevenueCat, and sells it on either paywall. A subscriber who buys one keeps paying for the subscription, so the app offers it to a person without Pro.

## 0.7.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.7.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The skill's Turn errors into messages section points to Errors in place of repeating it, and names the Package's bare operations.
- 63c1a8c: The Package skill is 500 lines or fewer. Its Events and Testing sections live in `skills/byarcadia-app-payments/references/`, each behind one line in `SKILL.md` that says when to open it. A README link into a section of another skill file is plain text.

## 0.7.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.7.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the root layout is `src/app/_layout.tsx`, and it imports `captureException` from `@/infra/error-reporting`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.7.0

### Minor Changes

- 9785531: A purchase and a restore read as what the store answered, whatever the app's callbacks do. The Package writes its state from the store's answer, then calls the app: an `onCustomerInfoUpdated` that throws no longer turns a paid purchase into `paywall_purchase_failed`, or a restore that found the purchase into `false`. This holds for a purchase, a restore, the start-up read and the SDK's customer-info listener.

  A throw from one of your callbacks reaches `onError` under the callback's name without `on`: `PaymentsOperation` gains `"customerInfoUpdated"` and `"trackEvent"`. A throw from `onError` itself is rethrown on a later task. `useOfferings` and `usePaywall` used outside `PaymentsProvider` now name themselves in their error.

- 650808f: **Breaking:** one hook, `usePurchaseFlow(source)`, purchases and restores, and each action resolves a named outcome: `PurchaseOutcome` (`"purchased" | "cancelled" | "failed" | "busy"`) and `RestoreOutcome` (`"restored" | "nothingFound" | "failed" | "busy"`). One purchase or restore runs at a time under a `PaymentsProvider`, from any screen; a call while one runs resolves `"busy"` with no store call, event or callback. `useRestore`, `usePayments().purchasePackage` and `usePayments().restorePurchases` are removed, and `usePaywall` drops `onPurchaseSuccess`, `onPurchaseFailed`, `onRestoreSuccess` and `onRestoreFailed`: its `handlePurchasePackage` and `handleRestorePurchases` resolve the outcome.

  ```diff
  - const { restore, isRestoring } = useRestore({ source: "settings", onRestoreFailed: showNotice });
  - const isRestored = await restore();
  + const { restore, pending } = usePurchaseFlow("settings");
  + const outcome = await restore();
  + if (outcome === "nothingFound" || outcome === "failed") {
  +   showNotice();
  + }
  ```

  ```diff
  - usePaywall({ variant: "main", monthlyOffer, annualOffer, onPurchaseSuccess: router.back });
  + const { handlePurchasePackage } = usePaywall({ variant: "main", monthlyOffer, annualOffer });
  + if ((await handlePurchasePackage()) === "purchased") {
  +   router.back();
  + }
  ```

  A purchase the store completes with the entitlement still inactive now resolves `"failed"` and reaches `onError` as `"purchase"` under the new code `PURCHASE_NOT_ENTITLED`; it was a silent `false`. `PaymentsOperation` loses `"purchaseSuccess"`, `"purchaseFailed"`, `"restoreSuccess"` and `"restoreFailed"`, the operations of the removed callbacks. `PaymentsEventMap` does not change.

- 1c73181: **Breaking:** `PaymentsProvider` takes the instance the app configured as a required `purchases` prop, and the Package imports only types from `react-native-purchases`, which stays a peer for them. `PaymentsPurchases`, the prop's type, is a `Pick` of the SDK's class: the calls the Package makes and the enums it reads. It leaves out `configure` and `setLogLevel`, so the type holds that the Package never configures the SDK. The `INIT_FAILED` cause for an SDK that is not configured now reads "configure the SDK before rendering `PaymentsProvider`".

  `./testing` exports `createFakePurchases(state?)`, a fresh fake with its own listeners on every call; `emitCustomerInfo` and `listenerCount` are methods of it. The default export, `emitCustomerInfo`, `listenerCount`, `resetFakePurchases` and the `react-native-purchases` alias are gone, with the `deps.inline` recipe: a test no longer needs either.

  ```diff
  - import Purchases from "react-native-purchases";
  - <PaymentsProvider entitlementName="Pro">
  + <PaymentsProvider purchases={Purchases} entitlementName="Pro">
  ```

  ```diff
  - import Purchases, { emitCustomerInfo, resetFakePurchases } from "@byarcadia-app/payments/testing";
  - beforeEach(() => resetFakePurchases());
  - Purchases.getOfferings = () => Promise.resolve(standardOfferings());
  + import { createFakePurchases } from "@byarcadia-app/payments/testing";
  + const purchases = createFakePurchases({ offerings: standardOfferings() });
  + // render <PaymentsProvider purchases={purchases} …>, then purchases.emitCustomerInfo(info)
  ```

- 5b82050: **Breaking:** a throw from one of your callbacks is rethrown on a later task when you passed no `onError`, where React Native's global handler, and Sentry with it, receives it. Before, the Package dropped it. In a release build an uncaught error ends the app, so an app that passes no `onError` and has a throwing callback now crashes where it ran on. Pass an `onError`, or fix the callback.
- b2fa031: **Breaking:** the `react-native` peer is `>=0.88`: Expo SDK 58 is the oldest SDK the Package supports, and its tests run on SDK 58's React Native 0.88 and React 19.3. An app on Expo SDK 57 moves to SDK 58 with the Package:

  ```diff
  - "expo": "~57.0.24",
  - "react-native": "0.86.3",
  + "expo": "~58.0.25",
  + "react-native": "0.88.1",
  ```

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
