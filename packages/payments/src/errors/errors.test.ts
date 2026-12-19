import { describe, expect, it } from "vite-plus/test";

import { errors } from "./errors.ts";

describe("errors.PURCHASE_FAILED", () => {
  it("leaves `package` out when no package was tried", () => {
    expect(errors.PURCHASE_FAILED(new Error("boom"))).not.toHaveProperty("package");
  });
});
