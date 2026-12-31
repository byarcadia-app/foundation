# Testing

Part of the `byarcadia-app-payments` skill. Read it to test a paywall or a restore.

## Testing

`@byarcadia-app/payments/testing` gives a test the `purchases` a `PaymentsProvider` takes.
`createFakePurchases()` returns a fresh one on every call, so a paywall screen renders on Node
without the native module and without `vi.mock`. It imports no test runner. The app swaps `react-native` itself, as any React Native test on Node does.
A test creates a fake, gives it its answers and hands it to the provider:

```tsx
import {
  createFakePurchases,
  customerInfo,
  entitlement,
  purchaseResult,
  standardOfferings,
} from "@byarcadia-app/payments/testing";

it("unlocks Pro after the annual purchase", async () => {
  const purchases = createFakePurchases({ offerings: standardOfferings() });
  purchases.purchasePackage = (pkg) =>
    Promise.resolve(purchaseResult(customerInfo([entitlement()]), pkg));

  render(
    <PaymentsProvider purchases={purchases} entitlementName="Pro">
      <Paywall />
    </PaymentsProvider>,
  );
  // …
});
```

A fake is a fresh install on a configured SDK: `isConfigured` resolves `true`, `getCustomerInfo` a
person who owns nothing, and the eligibility check `{}`. `getOfferings`, `purchasePackage` and
`restorePurchases` reject, naming themselves, until the test answers them: assign the method, or
spy with the runner, as in `vi.spyOn(purchases, "getOfferings").mockResolvedValue(standardOfferings())`.
The optional `state` argument changes where it starts: `customerInfo`, `isConfigured` and
`offerings`. Each fake holds its own listeners, so two providers in one test read two fakes in two
states. `purchases.emitCustomerInfo(info)` does what the native SDK does when RevenueCat reports new
customer info, such as a renewal, and `purchases.listenerCount()` says how many listeners the fake
holds.

### An approval

A purchase that waits is approved by its product and its purchase date, and the fixtures are bought on
1 September 2026. `customerInfo` takes the date of each product from the `latestPurchaseDate` of its
entitlement, so a test of `onPurchaseApproved` sets it:

```ts
purchases.purchasePackage = () =>
  Promise.reject(purchasesError(PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR));
// … ask for `lifetimePackage()`, then:
const latestPurchaseDate = new Date().toISOString();
purchases.emitCustomerInfo(customerInfo([{ ...lifetimeEntitlement, latestPurchaseDate }]));
```

### What the fake holds

The fake implements `PaymentsPurchases`: the calls the Package makes and the enums it reads. Any
other SDK method is `undefined` on it, and it has no `configure` or `setLogLevel`: the app configures
the real SDK at its root, outside the provider. The module also exports the SDK's enums
`INTRO_ELIGIBILITY_STATUS` whole, `PURCHASES_ERROR_CODE` with `PURCHASE_CANCELLED_ERROR`,
`STORE_PROBLEM_ERROR`, `NETWORK_ERROR`, `PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR`,
`PAYMENT_PENDING_ERROR` and `OFFLINE_CONNECTION_ERROR`, and
`PACKAGE_TYPE` with `ANNUAL`, `MONTHLY` and `LIFETIME`.

| fixture                                                  | builds                                                                                               |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `entitlement(overrides?)`                                | an active, renewing `ENTITLEMENT` (`"Pro"`) bought on the annual plan                                |
| `lifetimeEntitlement`                                    | an active `ENTITLEMENT` with no end date that does not renew, bought as a Lifetime unlock            |
| `customerInfo(active?, managementURL?)`                  | a person who owns the `active` entitlements; none is a fresh install                                 |
| `annualPackage()`, `monthlyPackage()`, `rescuePackage()` | the plans at 99,99 zł with a free week, 14,99 zł, and the rescue at 69,99 zł                         |
| `lifetimePackage()`, `rescueLifetimePackage()`           | Lifetime unlocks, Non-Consumable products with no subscription period, at 299,99 zł and at 199,99 zł |
| `offering(id, packages)`, `offerings(...list)`           | the answer to `getOfferings`; the first offering is `current`                                        |
| `standardOfferings({ lifetime?, rescueLifetime? })`      | `default` with annual and monthly, and `rescue`; each with the Lifetime package given                |
| `purchaseResult(info, pkg)`                              | the answer to `purchasePackage`                                                                      |
| `purchasesError(code)`                                   | what the SDK throws for `code`; `PURCHASE_CANCELLED_ERROR` is a cancel                               |
| `eligibility(productId, status)`                         | the eligibility answer for one product                                                               |
| `freeWeek`, `discountedFirstMonth`                       | intro prices: a free trial, and a paid first month                                                   |
