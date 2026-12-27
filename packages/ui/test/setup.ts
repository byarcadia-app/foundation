import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vite-plus/test";

import { resetStandIns } from "./stand-in-reset.ts";

afterEach(() => {
  // Unmounting runs effects that write to the stand-ins, so they are put back after it.
  cleanup();
  vi.restoreAllMocks();
  resetStandIns();
});
