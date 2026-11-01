import { cleanup } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

import { resetAppState } from "./react-native.ts";

afterEach(() => {
  cleanup();
  resetAppState();
});
