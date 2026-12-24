import { readFileSync } from "node:fs";

import { expect, test } from "vite-plus/test";

import { skillsCli } from "./manifest.ts";

test("installs the `skills` CLI at the version `agent-skills` syncs with", () => {
  const readme = new URL("../../../packages/agent-skills/README.md", import.meta.url);

  expect(readFileSync(readme, "utf8")).toContain(`pnpm dlx skills@${skillsCli} sync`);
});
