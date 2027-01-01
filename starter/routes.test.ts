import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

/** A `<Stack.Screen>` of a route with an id, up to the next one. */
const DETAIL_SCREEN =
  /<Stack\.Screen\b(?:(?!<Stack\.Screen\b)[\s\S])*?\bname="[^"]*\[(?:(?!<Stack\.Screen\b)[\s\S])*/g;

/** A function that leaves out its second argument, the params, cannot tell one id from another. */
const IGNORES_ID = /\bdangerouslySingular=\{\s*\([^,)]*\)\s*=>/;

// A screen shown for a second id goes back to the first one: the `byarcadia-app-stack-rules` skill.
it("gives each id of a detail route a screen of its own", () => {
  const app = join(import.meta.dirname, "src/app");
  const reusing = globSync("**/_layout.tsx", { cwd: app }).filter((layout) =>
    readFileSync(join(app, layout), "utf8")
      .match(DETAIL_SCREEN)
      ?.some((screen) => IGNORES_ID.test(screen)),
  );

  expect(reusing).toEqual([]);
});
