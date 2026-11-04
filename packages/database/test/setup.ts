import { focusManager, onlineManager } from "@tanstack/react-query";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

import { resetAppState } from "./react-native.ts";

afterEach(() => {
  cleanup();
  resetAppState();
  // TanStack Query's managers are singletons: each test starts online, with focus left to the default check.
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
});
