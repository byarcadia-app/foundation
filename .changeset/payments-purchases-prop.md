---
"@byarcadia-app/payments": minor
---

**Breaking:** `PaymentsProvider` takes the instance the app configured as a required `purchases` prop, and the Package imports only types from `react-native-purchases`, which stays a peer for them. `PaymentsPurchases`, the prop's type, is a `Pick` of the SDK's class: the calls the Package makes and the enums it reads. It leaves out `configure` and `setLogLevel`, so the type holds that the Package never configures the SDK. The `INIT_FAILED` cause for an SDK that is not configured now reads "configure the SDK before rendering `PaymentsProvider`".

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
