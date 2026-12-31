import { folderProblems } from "@byarcadia-app/oxlint-config/testing";
import { expect, it } from "vitest";

it("lays out src/ by topic", () => {
  expect(folderProblems({ root: import.meta.dirname })).toEqual([]);
});
