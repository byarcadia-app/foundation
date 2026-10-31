import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vite-plus/test";

beforeEach(() => {
  // Metro defines it in every app build; a test of a development build stubs it true.
  vi.stubGlobal("__DEV__", false);
});

afterEach(() => {
  cleanup();
});
