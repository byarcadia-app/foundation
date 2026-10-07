import { expect, test } from "vitest";

import { packageName } from "./index.ts";

test("names the Package as npm knows it", () => {
  expect(packageName).toBe("@byarcadia-app/payments");
});
