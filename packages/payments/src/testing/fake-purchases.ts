import type {
  CustomerInfo,
  CustomerInfoUpdateListener,
  PurchasesOfferings,
} from "react-native-purchases";

import type { PaymentsPurchases } from "#src/provider/config.ts";

import {
  customerInfo as freshCustomerInfo,
  INTRO_ELIGIBILITY_STATUS,
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
} from "./fixtures.ts";

/** A `PaymentsPurchases` of one test, with the two things only a test does: emit and count listeners. */
export type FakePurchases = PaymentsPurchases & {
  /** What the native SDK does when RevenueCat reports new customer info: reaches this instance's listeners. */
  emitCustomerInfo: (info: CustomerInfo) => void;
  /** How many customer info listeners this instance holds: none once every provider has unmounted. */
  listenerCount: () => number;
};

/** What a fake starts with; each field has a default that models a fresh install. */
export type FakePurchasesState = {
  /** What `getCustomerInfo` resolves. Default: a person who owns nothing. */
  customerInfo?: CustomerInfo;
  /** What `isConfigured` resolves. Default: `true`. */
  isConfigured?: boolean;
  /** What `getOfferings` resolves. Default: it rejects, naming itself, until the test assigns an answer. */
  offerings?: PurchasesOfferings;
};

const noAnswer = (name: string) => () =>
  Promise.reject(new Error(`Purchases.${name} has no answer: assign one in the test.`));

/**
 * A fresh stand-in for the instance an app hands `PaymentsProvider`, with its own listeners. A test
 * gives a call its answer by assigning the method, or through its runner's spy; a call it gave no
 * answer rejects and names itself.
 */
export function createFakePurchases(state: FakePurchasesState = {}): FakePurchases {
  const listeners = new Set<CustomerInfoUpdateListener>();
  const { customerInfo = freshCustomerInfo(), isConfigured = true, offerings } = state;

  return {
    PURCHASES_ERROR_CODE,
    PACKAGE_TYPE,
    INTRO_ELIGIBILITY_STATUS,
    isConfigured: () => Promise.resolve(isConfigured),
    addCustomerInfoUpdateListener: (listener) => {
      listeners.add(listener);
    },
    removeCustomerInfoUpdateListener: (listener) => listeners.delete(listener),
    getCustomerInfo: () => Promise.resolve(customerInfo),
    getOfferings: offerings ? () => Promise.resolve(offerings) : noAnswer("getOfferings"),
    purchasePackage: noAnswer("purchasePackage"),
    restorePurchases: noAnswer("restorePurchases"),
    // The store has no eligibility answer for any product.
    checkTrialOrIntroductoryPriceEligibility: () => Promise.resolve({}),
    emitCustomerInfo: (info) => {
      for (const listener of listeners) {
        listener(info);
      }
    },
    listenerCount: () => listeners.size,
  };
}
