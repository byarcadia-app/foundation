import { expect, test } from "vite-plus/test";

import { example } from "#src/index.ts";

test("example returns the value it is given", () => {
  expect(example("hello")).toBe("hello");
});
