import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vite-plus/test";

import { resetFakeLocalAuthentication } from "#src/testing/index.ts";

import { resetAppState } from "./react-native.ts";

beforeEach(() => {
  resetFakeLocalAuthentication();
});

afterEach(() => {
  cleanup();
  resetAppState();
  vi.useRealTimers();
});
