import { cleanup } from "@testing-library/react";
import Purchases from "react-native-purchases";
import { afterEach, beforeEach, vi } from "vite-plus/test";

import { resetFakePurchases } from "./fake-purchases.ts";
import { customerInfo } from "./fixtures.ts";
import { Linking, setPlatformOS } from "./react-native.ts";

beforeEach(() => {
  // Metro defines it in every app build; a test of a Release build stubs it false.
  vi.stubGlobal("__DEV__", true);
  resetFakePurchases();
  // A fresh install on iOS: RevenueCat knows the person, they own nothing, and the store has no
  // eligibility answer for any product.
  vi.mocked(Purchases.getCustomerInfo).mockResolvedValue(customerInfo());
  vi.mocked(Purchases.checkTrialOrIntroductoryPriceEligibility).mockResolvedValue({});
  setPlatformOS("ios");
  Linking.openURL.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
