// The fake `purchases` an app hands `PaymentsProvider` in its tests: a fresh one per call.
export {
  createFakePurchases,
  type FakePurchases,
  type FakePurchasesState,
} from "./fake-purchases.ts";

// The SDK's enums, and fixtures
export {
  annualPackage,
  customerInfo,
  discountedFirstMonth,
  eligibility,
  ENTITLEMENT,
  entitlement,
  freeWeek,
  INTRO_ELIGIBILITY_STATUS,
  lifetimeEntitlement,
  lifetimePackage,
  monthlyPackage,
  offering,
  offerings,
  PACKAGE_TYPE,
  purchaseResult,
  purchasesError,
  PURCHASES_ERROR_CODE,
  rescueLifetimePackage,
  rescuePackage,
  standardOfferings,
} from "./fixtures.ts";
