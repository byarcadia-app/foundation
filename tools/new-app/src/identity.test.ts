import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

import { directory } from "#test/fixture.ts";

import { makeApp } from "./app.ts";
import { identityOf, rename } from "./identity.ts";

/** Foundation's root, whose `starter/` is what an app is copied from. */
const foundation = fileURLToPath(new URL("../../../", import.meta.url));

/** Git's own files and what keeps its words: the synced skills, their lock and the References. */
const untouched =
  /^(?:\.git\/|\.agents\/|\.claude\/skills\/|\.ai\/references\.json$|skills-lock\.json$)/;

/** What names Foundation's own Starter, which `rename` leaves as it stands. */
const foundations = /https?:\/\/[^\s"'<>)\]]+|\b[Tt]he Starter\b/g;

test("leaves no placeholder of the Starter in an app made from HEAD, in a file or in its path", () => {
  const app = join(directory(), "daylight-arc");

  makeApp(foundation, { ref: "HEAD", target: app, identity: identityOf(app, {}) });

  const left = readdirSync(app, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(app, join(entry.parentPath, entry.name)))
    .filter((file) => !untouched.test(file))
    .filter((file) => {
      const content = readFileSync(join(app, file), "utf8").replaceAll(foundations, "");
      return /starter/i.test(`${file}\n${content}`);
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

test.each([
  "Copied from the Starter.",
  "The Starter's empty screen",
  "[Starter](https://github.com/byarcadia-app/foundation/tree/main/starter)",
  "Foundation's `starter/` holds it",
])("leaves %j, which names Foundation's Starter", (text) => {
  const link = text.startsWith("[") ? text.replace("[Starter]", "[Daylight Arc]") : text;

  expect(rename(text, identityOf("daylight-arc", {}))).toBe(link);
});

test("renames a storage key, whose `starter/` is no folder of Foundation", () => {
  expect(rename('"@starter/color-scheme"', identityOf("daylight-arc", {}))).toBe(
    '"@daylight-arc/color-scheme"',
  );
});
