import { routeProblems } from "@byarcadia-app/oxlint-config/testing";
import { expect, it } from "vitest";

// A screen shown for a second id goes back to the first one: the `byarcadia-app-stack-rules` skill.
it("gives each id of a detail route a screen of its own", () => {
  expect(routeProblems({ root: import.meta.dirname })).toEqual([]);
});
