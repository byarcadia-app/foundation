// What `folderProblems` says of an app's `src/`, over real folders.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { expect, it, onTestFinished } from "vite-plus/test";

import { folderProblems } from "./src/testing.ts";

const app = (files: readonly string[]): string => {
  const root = mkdtempSync(join(tmpdir(), "oxlint-folders-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });

  for (const file of files) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), "");
  }

  return root;
};

const many = (folder: string, count: number): string[] =>
  Array.from({ length: count }, (_, index) => `${folder}/file-${index}.ts`);

it("finds nothing in Modules laid out by topic", () => {
  const root = app([
    "src/modules/player/index.ts",
    "src/modules/player/player-screen.tsx",
    "src/modules/player/sound/slider.tsx",
    "src/modules/player/sound/slider.test.ts",
    "src/infra/storage/index.ts",
    "src/shared/time/format-day.ts",
  ]);

  expect(folderProblems({ root })).toEqual([]);
});

it("finds nothing in an app with no Module yet", () => {
  expect(folderProblems({ root: app(["src/app/index.tsx"]) })).toEqual([]);
});

it.each(["src/modules/player/hooks", "src/infra/storage/utils", "src/shared/components"])(
  "refuses %s, named for a kind of file",
  (folder) => {
    expect(folderProblems({ root: app([`${folder}/x.ts`]) })).toEqual([
      expect.stringContaining(`${folder}/ is named for a kind of file`),
    ]);
  },
);

it("refuses a folder inside a topic folder", () => {
  const root = app(["src/modules/player/sound/deep/x.ts", "src/shared/time/deep/x.ts"]);

  expect(folderProblems({ root })).toEqual([
    expect.stringContaining("src/modules/player/sound/deep/ lies inside a topic folder"),
    expect.stringContaining("src/shared/time/deep/ lies inside a topic folder"),
  ]);
});

it("refuses an index.ts in a topic folder", () => {
  const root = app(["src/modules/player/sound/index.ts", "src/shared/time/index.ts"]);

  expect(folderProblems({ root })).toEqual([
    expect.stringContaining("src/modules/player/sound/index.ts"),
    expect.stringContaining("src/shared/time/index.ts"),
  ]);
});

it("refuses a file of shared/ outside a topic folder", () => {
  expect(folderProblems({ root: app(["src/shared/format-day.ts"]) })).toEqual([
    expect.stringContaining("src/shared/format-day.ts lies outside a topic folder"),
  ]);
});

it("refuses more than 15 files beside each other, tests aside", () => {
  const root = app([
    ...many("src/modules/full", 15),
    "src/modules/full/file-0.test.ts",
    ...many("src/modules/over", 16),
    ...many("src/modules/player/sound", 16),
  ]);

  expect(folderProblems({ root })).toEqual([
    expect.stringContaining("src/modules/over/ holds 16 files"),
    expect.stringContaining("src/modules/player/sound/ holds 16 files"),
  ]);
});

it("lets a crowded folder hold what the app lists, and asks for the number to follow it down", () => {
  const root = app([...many("src/modules/old", 20), ...many("src/modules/grown", 21)]);
  const crowded = { "src/modules/old/": 20, "src/modules/grown/": 20 };

  expect(folderProblems({ root, crowded })).toEqual([
    expect.stringContaining("src/modules/grown/ holds 21 files"),
  ]);
  expect(folderProblems({ root, crowded: { ...crowded, "src/modules/grown/": 30 } })).toEqual([
    expect.stringContaining("crowded lists src/modules/grown/ with 30 files, and it holds 21"),
  ]);
});

it("asks to take a folder off the list once it is split or gone", () => {
  const root = app(many("src/modules/old", 3));

  expect(
    folderProblems({ root, crowded: { "src/modules/old/": 20, "src/modules/gone/": 20 } }),
  ).toEqual([
    expect.stringContaining("Take src/modules/old/ off crowded"),
    expect.stringContaining("Take src/modules/gone/ off crowded"),
  ]);
});

it.each([
  [3, []],
  [
    2,
    [
      "src/shared/ holds 3 files outside a topic folder, more than 2: move each new one into a topic folder.",
    ],
  ],
  [4, ["crowded lists src/shared/ with 4 files, and it holds 3: lower the number."]],
])("holds three loose files of shared/ to the %i the app lists", (listed, problems) => {
  const root = app([
    ...many("src/shared", 3),
    "src/shared/file-0.test.ts",
    "src/shared/time/format-day.ts",
  ]);

  expect(folderProblems({ root, crowded: { "src/shared/": listed } })).toEqual(problems);
});

it("asks to take shared/ off the list once no file is loose, or it is gone", () => {
  const crowded = { "src/shared/": 3 };

  expect(folderProblems({ root: app(["src/shared/time/format-day.ts"]), crowded })).toEqual([
    "Take src/shared/ off crowded: no file lies outside a topic folder.",
  ]);
  expect(folderProblems({ root: app(["src/app/index.tsx"]), crowded })).toEqual([
    "Take src/shared/ off crowded: it is gone.",
  ]);
});

it("holds a topic folder of a listed shared/ to 15 files, as any other", () => {
  const root = app(["src/shared/loose.ts", ...many("src/shared/time", 16)]);

  expect(folderProblems({ root, crowded: { "src/shared/": 1 } })).toEqual([
    expect.stringContaining("src/shared/time/ holds 16 files"),
  ]);
});
