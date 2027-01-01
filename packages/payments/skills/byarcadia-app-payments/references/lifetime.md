# A Lifetime unlock

Part of the `byarcadia-app-payments` skill. Read it to sell a Lifetime unlock: set it up in the
store, and sell it on the main paywall or the rescue paywall.

## A Lifetime unlock

A Lifetime unlock is a one-time purchase that grants the app's entitlement with no end date: the
entitlement a subscription grants, so `entitlementStatus` is `"active"` for both and
[gates the feature](provider.md#a-gated-feature), and `isLifetime` tells its buyer apart.

### In the store

The app may sell a Lifetime unlock in the default offering, in the rescue offering, or in both. On
top of the subscriptions' setup in App Store Connect and RevenueCat, it takes these steps:

1. **Create the product in App Store Connect.** Under In-App Purchases, not Subscriptions, add a
   **Non-Consumable** product, such as `myapp_9999_pro_lifetime`, and a cheaper one for the rescue
   offering, such as `myapp_6999_pro_lifetime_rescue`. Fill its localization and price as for a
   subscription. Family Sharing is the app's choice, and once on for a product it cannot be turned
   off.
2. **Attach it in RevenueCat.** Import the product, attach it to the same entitlement as the
   subscriptions, and put it in the Lifetime package of its offering:

   | offering  | package                  | product                          | read as                              |
   | --------- | ------------------------ | -------------------------------- | ------------------------------------ |
   | `default` | Lifetime, `$rc_lifetime` | `myapp_9999_pro_lifetime`        | `useOfferings().lifetimeOffer`       |
   | `rescue`  | Lifetime, `$rc_lifetime` | `myapp_6999_pro_lifetime_rescue` | `useOfferings().rescueLifetimeOffer` |

3. **Keep Apple's server notifications reaching RevenueCat**: under Apple App Store Server
   Notifications in the app's settings in RevenueCat, **Apply in App Store Connect** turns them on.
   A refund reaches RevenueCat only through them: without them, a person refunded for a Lifetime
   unlock keeps the entitlement, which never expires.

A consumable, such as a pack of credits, grants no entitlement: the app sells it through
`react-native-purchases` itself.

### On the paywall

The rescue paywall sells the rescue offering's Lifetime unlock as it sells the annual plan, and
tracks it as `"rescue_lifetime"`. `rescueLifetimeDiscountPercentage` says how much it saves:

```tsx
const { rescueLifetimeOffer } = useOfferings();

const rescue = usePaywall({
  variant: "rescue",
  rescueOffer: rescueLifetimeOffer,
  termsUrl,
  privacyUrl,
});
```

The main paywall's switch holds the monthly and the annual plan. A paywall that shows a Lifetime
unlock beside them keeps `usePaywall` for those two, the restore, the close and the legal links,
and buys the third card through `usePurchaseFlow`, under the same lock. The flow's source,
`"paywall"`, is the main paywall's own. The app keeps which card is chosen, and its buy button
calls `paywall.handlePurchasePackage()` for a subscription or `buyLifetime()`:

```tsx
const { monthlyOffer, annualOffer, lifetimeOffer } = useOfferings();
const paywall = usePaywall({ variant: "main", monthlyOffer, annualOffer, termsUrl, privacyUrl });
const { purchase } = usePurchaseFlow<"paywall">("paywall");

const buyLifetime = (): Promise<PurchaseOutcome> =>
  lifetimeOffer ? purchase(lifetimeOffer, "lifetime") : Promise.resolve("failed");
```

Offer a Lifetime unlock to a person without Pro. A subscriber who buys one keeps paying for the
subscription: neither the store nor RevenueCat cancels it, and the Package has no upgrade flow.
