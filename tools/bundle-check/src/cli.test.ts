import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const cli = fileURLToPath(new URL("cli.ts", import.meta.url));

test("an argument prints the usage and exits 2, before anything is packed", () => {
  const { status, stderr } = spawnSync(process.execPath, [cli, "--update"], { encoding: "utf8" });

  expect({ status, stderr }).toEqual({ status: 2, stderr: "Usage: pnpm bundle-check\n" });
});
