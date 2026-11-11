---
"@byarcadia-app/payments": minor
---

**Breaking:** one hook, `usePurchaseFlow(source)`, purchases and restores, and each action resolves a named outcome: `PurchaseOutcome` (`"purchased" | "cancelled" | "failed" | "busy"`) and `RestoreOutcome` (`"restored" | "nothingFound" | "failed" | "busy"`). One purchase or restore runs at a time under a `PaymentsProvider`, from any screen; a call while one runs resolves `"busy"` with no store call, event or callback. `useRestore`, `usePayments().purchasePackage` and `usePayments().restorePurchases` are removed, and `usePaywall` drops `onPurchaseSuccess`, `onPurchaseFailed`, `onRestoreSuccess` and `onRestoreFailed`: its `handlePurchasePackage` and `handleRestorePurchases` resolve the outcome.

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
