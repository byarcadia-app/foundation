// The fake SDK: a Consumer App's test config points `react-native-purchases` here.
export { default } from "#src/testing/fake-purchases.ts";
export {
  emitCustomerInfo,
  listenerCount,
  resetFakePurchases,
  type FakePurchases,
} from "#src/testing/fake-purchases.ts";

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
  LOG_LEVEL,
  monthlyPackage,
  offering,
  offerings,
  PACKAGE_TYPE,
  purchaseResult,
  purchasesError,
  PURCHASES_ERROR_CODE,
  rescuePackage,
  standardOfferings,
} from "#src/testing/fixtures.ts";
