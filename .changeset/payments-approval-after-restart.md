---
"@byarcadia-app/payments": minor
---

`onPurchaseApproved` runs for a purchase approved after the app was closed, once the app gives `PaymentsProvider` a place to keep the purchase that waits. With `@byarcadia-app/storage` it is one entry:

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
