import { vi } from "vite-plus/test";

import { createFakePurchases, type FakePurchases } from "#src/testing/index.ts";

// Every call the fake answers: the type fails when the fake gains or loses one.
const METHODS: {
  [
    Method in Exclude<
      keyof FakePurchases,
      | "PURCHASES_ERROR_CODE"
      | "PACKAGE_TYPE"
      | "INTRO_ELIGIBILITY_STATUS"
      | "emitCustomerInfo"
      | "listenerCount"
    >
  ]: Method;
} = {
  isConfigured: "isConfigured",
  addCustomerInfoUpdateListener: "addCustomerInfoUpdateListener",
  removeCustomerInfoUpdateListener: "removeCustomerInfoUpdateListener",
  getCustomerInfo: "getCustomerInfo",
  getOfferings: "getOfferings",
  purchasePackage: "purchasePackage",
  restorePurchases: "restorePurchases",
  checkTrialOrIntroductoryPriceEligibility: "checkTrialOrIntroductoryPriceEligibility",
};

/** A fresh fake with a `vi` spy on each call, to stub and assert. */
export function createSpiedPurchases(): FakePurchases {
  const fake = createFakePurchases();
  for (const method of Object.values(METHODS)) {
    vi.spyOn(fake, method);
  }

  return fake;
}

/** The fake of the running test: `beforeEach` swaps in a fresh one, so no test sees another's calls. */
export let purchases: FakePurchases = createSpiedPurchases();

export function resetSpiedPurchases(): void {
  purchases = createSpiedPurchases();
}
