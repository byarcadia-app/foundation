import { cpSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { directory } from "#test/fixture.ts";

import { identityOf, rename } from "./identity.ts";
import { git } from "./process.ts";

/** Foundation's root, whose `starter/` is what an app is copied from. */
const foundation = fileURLToPath(new URL("../../../", import.meta.url));

/** The files git tracks under `starter/`, but the synced skills, copied into a directory. */
function trackedStarter(): string {
  const copy = directory();
  const files = git(foundation, ["ls-files", "--", "starter"])
    .split("\n")
    .filter((file) => !/^starter\/(?:\.agents\/|\.claude\/skills\/|skills-lock\.json$)/.test(file));
  for (const file of files) {
    cpSync(join(foundation, file), join(copy, file), { verbatimSymlinks: true });
  }
  return copy;
}

test("leaves no placeholder of the Starter as it stands, in a file or in its path", () => {
  const copy = trackedStarter();
  const identity = identityOf("daylight-arc", {});
  const left = readdirSync(copy, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => {
      // `catalog:starter` names a catalog, and the command writes the version in its place.
      const content = readFileSync(path, "utf8").replaceAll("catalog:starter", "");
      const file = relative(join(copy, "starter"), path);
      return /starter/i.test(`${file}\n${rename(content, identity)}`);
    });

  expect(left).toEqual([]);
});

test("derives the display name and the bundle id from the folder's name", () => {
  expect(identityOf(join(directory(), "my-arc-2"), {})).toEqual({
    slug: "my-arc-2",
    name: "My Arc 2",
    bundleId: "com.byarcadia.myarc2",
  });
});

test("replaces the placeholder once, so a name that holds it stays as given", () => {
  const identity = identityOf("starter-kit", { name: "Starter Kit" });

  expect(rename('"Starter" "starter" com.byarcadia.starter.dev', identity)).toBe(
    '"Starter Kit" "starter-kit" com.byarcadia.starterkit.dev',
  );
});
