import { expect, test } from "vite-plus/test";

import { checkAdrConsequences } from "#src/adr-consequences.ts";
import { adr, FIRST_BULLET, repository, write } from "#test/fixture.ts";

const RECORD = "docs/adr/0001-a-decision.md";

test("a bullet about one Package with a sentence that opens with another fails, naming both", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    adr("`a` takes the module whole. `b` takes it on the same terms. `b` types only its calls."),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET, subject: "a", others: ["b"] },
  ]);
});

test("a Package named anywhere but at a sentence's start is a mention, and so is any other code", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    adr(
      "`a` takes `getLocales` rather than declaring `expo-localization` a peer, as `b` does.",
      "`a` waits for `Purchases.isConfigured()`. `expo` is its peer. The app keeps `b`.",
      "`a` builds the options; the app keeps `react-i18next`. `a` installs its rules first.",
    ),
  );

  expect(checkAdrConsequences(root)).toEqual([]);
});

test("only the bullets under the Consequences heading are judged", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    [
      "# A decision",
      "",
      "- `a` takes the module whole. `b` takes it too.",
      "",
      "## Considered options",
      "",
      "- `a` initializes its SDK. `b` initializes its own.",
      "",
      "## Consequences",
      "",
      "- `a` takes the module whole.",
      "",
      "## Notes",
      "",
      "- `a` takes the module whole. `b` takes it too.",
      "",
    ].join("\n"),
  );
  write(root, "docs/adr/README.md", adr("`a` takes the module whole. `b` takes it too."));

  expect(checkAdrConsequences(root)).toEqual([]);
});

test("Packages joined at a sentence's start are each its subject", () => {
  const root = repository("a", "b", "c");
  write(
    root,
    RECORD,
    adr("`a` and `b` take the app's module whole.", "`b`, `c` or `a` takes `onError`."),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET, subject: "a", others: ["b"] },
    { file: RECORD, line: FIRST_BULLET + 1, subject: "b", others: ["c", "a"] },
  ]);
});

test("a fenced block is not read: neither its bullets nor its headings", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    [
      "## Consequences",
      "",
      "- `a` takes the module whole:",
      "",
      "  ```md",
      "  - `b` takes it too. `a` takes it as well.",
      "  ```",
      "",
      "```md",
      "## Setup",
      "```",
      "",
      "- `a` takes `onError`. `b` takes it too.",
      "",
    ].join("\n"),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: 13, subject: "a", others: ["b"] },
  ]);
});

test("a clause after a semicolon opens a sentence too", () => {
  const root = repository("a", "b");
  write(root, RECORD, adr("`a` takes the module whole; `b` takes it too!"));

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET, subject: "a", others: ["b"] },
  ]);
});

test("a Package's published name opens a sentence as its short name does", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    adr("`@fixture/a` takes the module whole. `a` types only its calls. `@fixture/b` does too."),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET, subject: "a", others: ["b"] },
  ]);
});

test("a bullet goes on in the lines it wraps onto, and the next bullet starts a new one", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    adr(
      "`a` takes the module whole.\n  `b` takes it too.",
      "`b` takes `onError`.",
      "`a` takes `onAsked`.\n`b` takes it too.",
    ),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET, subject: "a", others: ["b"] },
    { file: RECORD, line: FIRST_BULLET + 3, subject: "a", others: ["b"] },
  ]);
});

test("a shared bullet, one that opens without a Package, fails on a sentence that opens with one", () => {
  const root = repository("a", "b");
  write(
    root,
    RECORD,
    adr(
      "Errors reach the app through `onError`. A Package never imports `b`.",
      "Errors reach the app through `onError`. `a` takes `onAsked` for its one event.",
    ),
  );

  expect(checkAdrConsequences(root)).toEqual([
    { file: RECORD, line: FIRST_BULLET + 1, subject: undefined, others: ["a"] },
  ]);
});
