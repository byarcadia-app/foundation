---
status: accepted
---

# `payments` sells subscriptions and a Lifetime unlock, never consumables

`payments` sells subscriptions and a Lifetime unlock, each with an optional Rescue offer, because both grant the one entitlement the Package tracks: `isPro` reads `entitlements.active[entitlementName]`, whichever product granted it. A consumable, such as a pack of credits, grants no entitlement and stays on the SDK, which the app owns (ADR 0007). The main paywall keeps two plans, monthly and annual; a third card, such as a Lifetime unlock beside them, is the app's own, built on `usePurchaseFlow`.

Each plan names itself in the purchase events, so a dashboard tells a lifetime buyer from a subscriber. `"lifetime"` comes from the default offering and `"rescue_lifetime"` from the rescue offering, beside `"monthly"`, `"annual"` and `"rescue"`, which keeps meaning the rescue offering's annual plan, so the dashboards built on it hold.

## Considered options

- **Leave a Lifetime unlock to the SDK**, as the Package skill did for any plan past two. The closed plan and event unions would force an app to mislabel the purchase or fork the Package.
- **One `rescueOffer` that is either annual or lifetime, with a `rescueKind` field.** Every app would branch on the union.
- **A third plan in `usePaywall({ variant: "main" })`.** Deferred until a second Consumer App ships the same three-card paywall.

## Consequences

- `payments` reads the `LIFETIME` package of the default and of the rescue offering as `lifetimeOffer` and `rescueLifetimeOffer`, beside the annual `rescueOffer`, and sells either rescue package through `usePaywall({ variant: "rescue" })`, which names the plan from the package's type. Its `Plan` and `PaymentsEventMap` take `"lifetime"` and `"rescue_lifetime"`, and `paywall_subscription_type_changed` keeps `"monthly" | "annual"`. `usePayments().isLifetime` is `isPro` with no `expirationDate`, since `willRenew` does not tell a Lifetime unlock apart. Its README tells the app to offer a Lifetime unlock to a person without Pro: a subscriber who buys one keeps paying for the subscription, as neither the store nor RevenueCat cancels it, and the Package adds no upgrade flow.
- A purchase that grants no entitlement, such as a consumable, stays on the vendor SDK the app owns, and no Package wraps it.
