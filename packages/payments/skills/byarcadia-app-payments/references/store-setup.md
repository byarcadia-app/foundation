# Store setup

Part of the `byarcadia-app-payments` skill. Read it to set up the entitlement, offerings and subscriptions in RevenueCat and App Store Connect.

## Store setup

This walkthrough sets up iOS subscriptions in RevenueCat and App Store Connect. It ends with what
the hooks read: a monthly and an annual plan in one offering, a free trial on the annual plan, and
a rescue offer, one discounted annual plan in a second offering. A Lifetime unlock in either
offering is optional: [A Lifetime unlock](lifetime.md#a-lifetime-unlock) adds one.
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
   ([A Test Store key in a Release build](provider.md#a-test-store-key-in-a-release-build)).
3. **Register the app in App Store Connect** under the same bundle identifier. With EAS, meet the
   [EAS Submit prerequisites](https://docs.expo.dev/submit/ios/), then build and submit once.
4. **Connect RevenueCat to App Store Connect.** Under Apps & providers, add an App Store app with
   the exact bundle identifier, then fill in its **In-app purchase key** and its **App Store
   Connect API key**, both from App Store Connect.
5. **Turn on Apple's server notifications.** In the app's settings in RevenueCat, press **Apply in
   App Store Connect** under Apple App Store Server Notifications.
6. **Configure RevenueCat in the app** with the public API key the app's settings show, as
   [Setup](../SKILL.md#setup) does. Keep it in `.env.local` as `EXPO_PUBLIC_REVENUECAT_KEY`; an EAS build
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
   The Test Store has
   [products of its own](https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store): create
   one for each product of step 8 and attach it to the same package and the entitlement, or
   `useOfferings` finds no offer for it. On a device, StoreKit's
   [sandbox](https://developer.apple.com/documentation/storekit/testing-in-app-purchases-with-sandbox)
   runs them against App Store Connect with a sandbox Apple ID. The app's unit tests use
   [`./testing`](testing.md#testing).
