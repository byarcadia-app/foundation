import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vite-plus/test";

import { Linking, setPlatformOS } from "./react-native.ts";
import { resetSpiedPurchases } from "./spied-purchases.ts";

beforeEach(() => {
  // Metro defines it in every app build; a test of a Release build stubs it false.
  vi.stubGlobal("__DEV__", true);
  // A fresh install, on iOS.
  resetSpiedPurchases();
  setPlatformOS("ios");
  Linking.openURL.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
