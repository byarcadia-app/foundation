import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { lintVersions, toolDir } from "./test/consumer-app.ts";

function section(markdown: string, heading: string): string {
  const start = markdown.indexOf(`\n## ${heading}\n`);
  if (start === -1) {
    throw new Error(`The README has no "## ${heading}" section`);
  }
  const rest = markdown.slice(start + 1);
  const next = rest.indexOf("\n## ", 1);

  return next === -1 ? rest : rest.slice(0, next);
}

const versions = section(readFileSync(join(toolDir, "README.md"), "utf8"), "Versions");

test("the README names the oxlint the tests run on", () => {
  expect(versions).toContain(`oxlint ${lintVersions.oxlint}`);
});

test("the README names the `oxlint-tsgolint` the tests run on", () => {
  expect(versions).toContain(`\`oxlint-tsgolint\` ${lintVersions.tsgolint}`);
});
