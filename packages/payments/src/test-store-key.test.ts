import { describe, expect, it, vi } from "vite-plus/test";

import { isTestStoreKeyInRelease } from "./test-store-key.ts";

describe("isTestStoreKeyInRelease", () => {
  it("catches a Test Store key in a Release build", () => {
    vi.stubGlobal("__DEV__", false);

    expect(isTestStoreKeyInRelease("test_abc")).toBe(true);
  });

  it("lets a Test Store key through in a development build", () => {
    expect(isTestStoreKeyInRelease("test_abc")).toBe(false);
  });

  it("lets a store key or no key through in a Release build", () => {
    vi.stubGlobal("__DEV__", false);

    expect(isTestStoreKeyInRelease("appl_abc")).toBe(false);
    expect(isTestStoreKeyInRelease("goog_abc")).toBe(false);
    expect(isTestStoreKeyInRelease(undefined)).toBe(false);
  });
});
