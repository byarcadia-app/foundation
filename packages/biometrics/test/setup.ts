import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vite-plus/test";

import { resetAppState } from "./react-native.ts";

afterEach(() => {
  cleanup();
  resetAppState();
  vi.useRealTimers();
});
