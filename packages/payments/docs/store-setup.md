# Store setup

This walkthrough sets up iOS subscriptions in RevenueCat and App Store Connect for an app that
installs `@byarcadia-app/payments`. It ends with what the hooks read: a monthly and an annual plan
in one offering, a free trial on the annual plan, and a rescue offer, one discounted annual plan in
a second offering. RevenueCat's [quickstart](https://www.revenuecat.com/docs/getting-started/quickstart)
covers Google Play.

The setup ends with this catalog in RevenueCat:

| RevenueCat object | identifier                         | holds                                     | read as                                       |
| ----------------- | ---------------------------------- | ----------------------------------------- | --------------------------------------------- |
| entitlement       | the app's `entitlementName`: `Pro` | all three products                        | `usePayments().isPro`                         |
| offering          | `default`                          | the monthly and the annual product        | `useOfferings().monthlyOffer`, `.annualOffer` |
| offering          | `rescue`                           | the rescue product, in its Annual package | `useOfferings().rescueOffer`                  |

Screenshots of each step, taken in March 2026, are in the archive of `@byarcadia-app/plutus`, the
Package `payments` replaces:
[`docs/assets/payment-setup`](https://github.com/byarcadia-app/plutus/tree/d331759ae30a405352c2a1e4641c6f1f59643c0e/docs/assets/payment-setup),
in the order of the steps below. RevenueCat's and Apple's dashboards may look different since.

## Before you start

- An Apple Developer Program membership, with the Paid Apps Agreement accepted in App Store
  Connect. Without it, creating a subscription fails with no error.
- A [RevenueCat](https://www.revenuecat.com/docs/welcome/overview) account.
- The app's bundle identifier in its Expo config, `ios.bundleIdentifier` in `app.json` or
  `app.config.ts`.
- `@byarcadia-app/payments` and `react-native-purchases` installed, as
  [Setup](../README.md#setup) shows.

## 1. Create the RevenueCat project

In the RevenueCat dashboard, create a project and pick React Native as its platform. The setup
wizard proposes a `Pro` entitlement with monthly and yearly packages: accept them, since they match
what the hooks read.

The wizard ends with a Test Store API key, `test_…`. With it, purchases run against RevenueCat's
[Test Store](https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store), with no App Store
connection. Keep it for development builds: RevenueCat aborts a Release build configured with it
([A Test Store key in a Release build](provider.md#a-test-store-key-in-a-release-build)).

## 2. Register the app in App Store Connect

RevenueCat needs an App Store Connect app with the same bundle identifier. With EAS, meet the
[EAS Submit prerequisites](https://docs.expo.dev/submit/ios/), then build and submit once: the app
then shows in App Store Connect, and the RevenueCat dashboard offers to set it up for the App Store.

## 3. Connect RevenueCat to App Store Connect

In the RevenueCat dashboard, open Apps & providers and add a new App Store app. Enter its name and
the exact bundle identifier of the Expo config. Then fill in its two keys:

- the **In-app purchase key**, with which RevenueCat records StoreKit 2 transactions;
- the **App Store Connect API key**, with which it imports products and syncs prices.

Both come from App Store Connect, as the
[quickstart](https://www.revenuecat.com/docs/getting-started/quickstart) shows. Apps on the same
Apple developer account and RevenueCat account may share them.

## 4. Turn on Apple's server notifications

In the app's settings in RevenueCat, find Apple App Store Server Notifications and press **Apply in
App Store Connect**. It sets the production and the sandbox URL in App Store Connect, under App
Information. [Apple server notifications](https://www.revenuecat.com/docs/platform-resources/server-notifications/apple-server-notifications)
shows the manual setup.

## 5. Configure RevenueCat in the app

The app's settings in RevenueCat show its public API key for the App Store. The app passes it to
`Purchases.configure` at module scope in its root layout, before `PaymentsProvider` renders, as
[Setup](../README.md#setup) shows. The provider takes no key: the app owns the SDK.

- Keep the key in `.env.local` as `EXPO_PUBLIC_REVENUECAT_KEY`. An EAS build reads it from the
  [EAS environment](https://docs.expo.dev/eas/environment-variables/) its build profile names.
- `entitlementName` matches the entitlement's identifier in RevenueCat exactly, case included.
- RevenueCat gives each store its own public key, so an app on both stores picks one by
  `Platform.OS`.

## 6. Create the subscriptions in App Store Connect

### The subscription group

In App Store Connect, open the app's Subscriptions and create a subscription group, such as `Pro`.
A person holds one subscription of a group at a time.
[iOS products](https://www.revenuecat.com/docs/getting-started/entitlements/ios-products) shows each
screen.

### The products

Add three subscriptions to the group. A product ID of the form `<app>_<price>_pro` keeps them
apart:

| plan    | product ID              | duration |
| ------- | ----------------------- | -------- |
| monthly | `myapp_699_pro`         | 1 month  |
| annual  | `myapp_3499_pro`        | 1 year   |
| rescue  | `myapp_2499_pro_rescue` | 1 year   |

The rescue plan costs less than the annual one. `useOfferings` gives its saving as
`rescueOffsetDiscountPercentage`, and none when it costs as much or more.

The reference name is for App Store Connect only. The first subscription goes to review with a new
app version. A new product shows Missing Metadata until its localization is filled in.

### Prices and availability

For each product, set the price in USD under Subscription Prices, and the countries under
Availability. App Store Connect converts the price to each other currency, which can leave a
regional price higher than its market bears: review them before launch.

### The free trial

Open the annual subscription, press **+** under Subscription Prices and pick **Create Introductory
Offer**. Set its type to **Free** and its duration to **1 Week**.

`useOfferings().annualHasTrial` is `true` only while this person can still get the trial: on iOS
the store answers for each product ([useOfferings](hooks.md#useofferings)). A free introductory
offer on the monthly plan shows as `monthlyHasTrial` the same way; one on the rescue plan is not
read.

## 7. Build the product catalog in RevenueCat

### Import the products

In the RevenueCat dashboard, open Product catalog, then Products, add a new App Store product and
press **Import Products**. Import all three.
[Products](https://www.revenuecat.com/docs/offerings/products-overview) covers the catalog.

### The entitlement

Under Entitlements, keep the one the wizard created or create one, and attach all three products, so
the rescue plan grants it too. Its identifier is the `entitlementName` the app passes,
case-sensitive. [Entitlements](https://www.revenuecat.com/docs/getting-started/entitlements) covers
the rest.

### The offerings

Fill two offerings:

| offering  | package                | product                 |
| --------- | ---------------------- | ----------------------- |
| `default` | Monthly, `$rc_monthly` | `myapp_699_pro`         |
| `default` | Annual, `$rc_annual`   | `myapp_3499_pro`        |
| `rescue`  | Annual, `$rc_annual`   | `myapp_2499_pro_rescue` |

`useOfferings` finds a plan by its package's type, never by its product ID. The monthly plan is the
`MONTHLY` package of `default`, the annual plan its `ANNUAL` package, and the rescue offer the
`ANNUAL` package of `rescue`, so a product in a custom package is never read. It reads each offering
by its identifier, so the offering RevenueCat marks current makes no difference to it. Offerings
with other identifiers go to the provider's `offerings` prop ([Props](provider.md#props)).

## 8. Test

- In a development build, the Test Store key from step 1 runs purchases with no App Store account.
- On a device, StoreKit's
  [sandbox](https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox)
  runs them against App Store Connect, with a sandbox Apple ID.
- In the app's unit tests, `@byarcadia-app/payments/testing` stands in for the SDK
  ([Testing](../README.md#testing)).

## Next

- [PaymentsProvider](provider.md): its props, its callbacks and how it starts.
- [Hooks](hooks.md): the paywall built on `useOfferings`, `usePaywall` and `useRescuePaywall`.
- [Errors](errors.md): what reaches `onError`, and what the app does with each code.
