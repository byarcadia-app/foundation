import { vi } from "vite-plus/test";

import Purchases, { resetFakePurchases, type FakePurchases } from "#src/testing/index.ts";

// Every method of the fake: the type fails when the fake gains or loses one.
const METHODS: { [Method in keyof FakePurchases]: Method } = {
  configure: "configure",
  isConfigured: "isConfigured",
  setLogLevel: "setLogLevel",
  addCustomerInfoUpdateListener: "addCustomerInfoUpdateListener",
  removeCustomerInfoUpdateListener: "removeCustomerInfoUpdateListener",
  getCustomerInfo: "getCustomerInfo",
  getOfferings: "getOfferings",
  purchasePackage: "purchasePackage",
  restorePurchases: "restorePurchases",
  checkTrialOrIntroductoryPriceEligibility: "checkTrialOrIntroductoryPriceEligibility",
};

/** The published fake, back to its defaults, with a `vi` spy on every method to stub and assert. */
export function resetSpiedPurchases(): void {
  resetFakePurchases();
  for (const method of Object.values(METHODS)) {
    vi.spyOn(Purchases, method);
  }
}
