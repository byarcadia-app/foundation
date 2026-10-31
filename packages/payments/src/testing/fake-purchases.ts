import type RealPurchases from "react-native-purchases";
import type { CustomerInfo, CustomerInfoUpdateListener } from "react-native-purchases";

import { customerInfo } from "#src/testing/fixtures.ts";

/** The SDK calls the Package makes, and the two an app makes at its root. */
export type FakePurchases = Pick<
  typeof RealPurchases,
  | "configure"
  | "isConfigured"
  | "setLogLevel"
  | "addCustomerInfoUpdateListener"
  | "removeCustomerInfoUpdateListener"
  | "getCustomerInfo"
  | "getOfferings"
  | "purchasePackage"
  | "restorePurchases"
  | "checkTrialOrIntroductoryPriceEligibility"
>;

const listeners = new Set<CustomerInfoUpdateListener>();

const noAnswer = (name: keyof FakePurchases) => () =>
  Promise.reject(new Error(`Purchases.${name} has no answer: assign one in the test.`));

// A fresh install on an SDK the app has configured: RevenueCat knows the person, they own nothing,
// and the store has no eligibility answer for any product.
const defaults = (): FakePurchases => ({
  configure: () => {},
  isConfigured: () => Promise.resolve(true),
  setLogLevel: () => Promise.resolve(),
  addCustomerInfoUpdateListener: (listener) => {
    listeners.add(listener);
  },
  removeCustomerInfoUpdateListener: (listener) => listeners.delete(listener),
  getCustomerInfo: () => Promise.resolve(customerInfo()),
  getOfferings: noAnswer("getOfferings"),
  purchasePackage: noAnswer("purchasePackage"),
  restorePurchases: noAnswer("restorePurchases"),
  checkTrialOrIntroductoryPriceEligibility: () => Promise.resolve({}),
});

/**
 * Stands in for `react-native-purchases`' default export. A test gives a call its answer by assigning
 * the method, or through its runner's spy; `resetFakePurchases` puts every default back.
 */
const Purchases: FakePurchases = defaults();

export default Purchases;

/** Back to a fresh install with no listeners. Calls a test gave no answer reject and name themselves. */
export function resetFakePurchases(): void {
  listeners.clear();
  Object.assign(Purchases, defaults());
}

/** What the native SDK does when RevenueCat reports new customer info. */
export function emitCustomerInfo(info: CustomerInfo): void {
  for (const listener of listeners) {
    listener(info);
  }
}

/** How many customer info listeners are registered: none once every provider has unmounted. */
export function listenerCount(): number {
  return listeners.size;
}
