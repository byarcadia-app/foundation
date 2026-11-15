import { expect, test } from "vite-plus/test";
import * as z from "zod/mini";

import { repository, write } from "#test/fixture.ts";

import { listUnits, readManifest } from "./units.ts";

const nameSchema = z.object({ name: z.string() });

test("lists each directory with a package.json, packages before tools, each group by name", () => {
  const root = repository();
  write(root, "tools/b/package.json", '{ "name": "@fixture/tool-b" }');
  write(root, "packages/b/package.json", '{ "name": "@fixture/b" }');
  write(root, "packages/a/package.json", '{ "name": "@fixture/a" }');
  write(root, "packages/no-manifest/README.md", "# none\n");
  write(root, "packages/file.json", "{}");

  expect(listUnits(nameSchema, root)).toEqual([
    { dir: "packages/a", manifest: { name: "@fixture/a" } },
    { dir: "packages/b", manifest: { name: "@fixture/b" } },
    { dir: "tools/b", manifest: { name: "@fixture/tool-b" } },
  ]);
  expect(listUnits(nameSchema, root, ["tools"])).toEqual([
    { dir: "tools/b", manifest: { name: "@fixture/tool-b" } },
  ]);
});

test("a group the repository lacks holds no unit", () => {
  const root = repository();
  write(root, "packages/a/package.json", '{ "name": "@fixture/a" }');

  expect(listUnits(nameSchema, root, ["tools"])).toEqual([]);
});

test("a manifest the schema refuses fails with its path and the bad field", () => {
  const root = repository();
  write(root, "packages/a/package.json", '{ "name": 1 }');

  expect(() => listUnits(nameSchema, root)).toThrow(/packages\/a\/package\.json is malformed:\n/);
  expect(() => listUnits(nameSchema, root)).toThrow(/at name/);
});

test("reads the root's manifest, or one unit's", () => {
  const root = repository();
  write(root, "package.json", '{ "name": "root", "private": true }');
  write(root, "tools/b/package.json", '{ "name": "@fixture/tool-b" }');

  expect(readManifest(nameSchema, root)).toEqual({ name: "root" });
  expect(readManifest(nameSchema, root, "tools/b")).toEqual({ name: "@fixture/tool-b" });
});
