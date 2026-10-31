---
"@byarcadia-app/payments": minor
---

**Breaking:** the app configures RevenueCat, and `PaymentsProvider` takes no `apiKey` or `logLevel`.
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
