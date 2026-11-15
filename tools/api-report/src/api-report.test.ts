import { existsSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { commit, repository, write } from "#test/fixture.ts";

import { checkApiReports, updateApiReports } from "./api-report.ts";
import { breakingNotFirst } from "./changesets.ts";

const twoExports = "export declare function a(): void;\nexport declare function b(): void;\n";
const oneExport = "export declare function a(): void;\n";

type Manifest = {
  name: string;
  private?: boolean;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional: boolean }>;
};

/** A unit whose `build` script packs it, as every Package's does. */
function unit(root: string, dir: string, manifest: Manifest): void {
  write(
    root,
    `${dir}/package.json`,
    JSON.stringify({ ...manifest, scripts: { build: "vp pack" } }),
  );
}

function build(root: string, dir: string, declarations: string): void {
  write(root, `${dir}/dist/index.d.ts`, declarations);
}

function changeset(root: string, id: string, ...names: string[]): void {
  const releases = names.map((name) => `"${name}": minor\n`).join("");
  write(root, `.changeset/${id}.md`, `---\n${releases}---\n\nA change.\n`);
}

function frontmatter(bump: string): string {
  return `---\n"@fixture/a": ${bump}\n---\n\n`;
}

/** Commits `@fixture/a` with two exports as the base, then drops one and regenerates its report. */
function dropExportSinceBase(root: string): string {
  unit(root, "packages/a", { name: "@fixture/a" });
  build(root, "packages/a", twoExports);
  updateApiReports(root);
  const base = commit(root);
  build(root, "packages/a", oneExport);
  updateApiReports(root);
  return base;
}

test("a report changed since the base with no changeset for its unit fails the check", () => {
  const root = repository();
  const base = dropExportSinceBase(root);

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a report whose `//#region` comments alone changed since the base needs no changeset", () => {
  const root = repository();
  unit(root, "packages/a", { name: "@fixture/a" });
  build(root, "packages/a", `//#region src/a.d.ts\n${oneExport}//#endregion\n`);
  updateApiReports(root);
  const base = commit(root);

  build(root, "packages/a", `//#region src/index.d.ts\n${oneExport}//#endregion\n`);
  updateApiReports(root);

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a changeset for another unit leaves a changed report uncovered", () => {
  const root = repository();
  unit(root, "packages/b", { name: "@fixture/b" });
  build(root, "packages/b", oneExport);
  const base = dropExportSinceBase(root);
  updateApiReports(root);
  changeset(root, "b-only", "@fixture/b");

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a changeset already on the base leaves a changed report uncovered", () => {
  const root = repository();
  changeset(root, "earlier", "@fixture/a");
  const base = dropExportSinceBase(root);

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a changeset from the base edited since then covers a changed report", () => {
  const root = repository();
  changeset(root, "earlier", "@fixture/b");
  const base = dropExportSinceBase(root);
  changeset(root, "earlier", "@fixture/a", "@fixture/b");

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a changeset may name its unit in single quotes or bare", () => {
  const root = repository();
  const base = dropExportSinceBase(root);
  write(root, ".changeset/quotes.md", "---\n'@fixture/a': patch\nother: minor\n---\n\nA change.\n");

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a changeset whose frontmatter names no release fails loudly", () => {
  const root = repository();
  const base = dropExportSinceBase(root);
  write(root, ".changeset/broken.md", "---\n@fixture/a minor\n---\n\nA change.\n");

  expect(() => checkApiReports(root, base)).toThrow(/broken\.md/);
});

test("a `none` bump leaves a changed report uncovered", () => {
  const root = repository();
  const base = dropExportSinceBase(root);
  write(root, ".changeset/none.md", '---\n"@fixture/a": none\n---\n');

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a changeset with CRLF line endings and a comment covers a changed report", () => {
  const root = repository();
  const base = dropExportSinceBase(root);
  write(root, ".changeset/crlf.md", '---\r\n# why\r\n"@fixture/a": patch\r\n---\r\n\r\nFix.\r\n');

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a new public unit needs a changeset for its first report", () => {
  const root = repository();
  const base = commit(root);
  unit(root, "packages/a", { name: "@fixture/a" });
  build(root, "packages/a", oneExport);
  updateApiReports(root);

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a unit that turns public needs a changeset for its first report", () => {
  const root = repository();
  unit(root, "packages/a", { name: "@fixture/a", private: true });
  const base = commit(root);
  unit(root, "packages/a", { name: "@fixture/a" });
  build(root, "packages/a", oneExport);
  updateApiReports(root);

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "no-changeset" }]);
});

test("a unit already public at the base needs no changeset for its first report", () => {
  const root = repository();
  unit(root, "packages/a", { name: "@fixture/a" });
  const base = commit(root);
  build(root, "packages/a", oneExport);
  updateApiReports(root);

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a public unit with no build script, such as a JSON preset, passes the check with no report", () => {
  const root = repository();
  write(root, "tools/preset/package.json", JSON.stringify({ name: "@fixture/preset" }));
  const base = commit(root);

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a public unit whose build emitted no declarations fails the check", () => {
  const root = repository();
  unit(root, "packages/a", { name: "@fixture/a" });
  const base = commit(root);

  expect(checkApiReports(root, base)).toEqual([{ unit: "@fixture/a", reason: "unbuilt" }]);
});

test("updating keeps the report of a public unit whose build emitted no declarations", () => {
  const root = repository();
  unit(root, "packages/a", { name: "@fixture/a" });
  write(root, "packages/a/api-report/index.d.ts", oneExport);

  expect(updateApiReports(root)).toEqual([{ unit: "@fixture/a", reason: "unbuilt" }]);
  expect(existsSync(join(root, "packages/a/api-report/index.d.ts"))).toBe(true);
});

test("a private unit gets no report", () => {
  const root = repository();
  unit(root, "tools/p", { name: "@fixture/p", private: true });
  build(root, "tools/p", oneExport);

  updateApiReports(root);

  expect(existsSync(join(root, "tools/p/api-report"))).toBe(false);
});

test("updating removes the report of a private unit", () => {
  const root = repository();
  unit(root, "tools/p", { name: "@fixture/p", private: true });
  build(root, "tools/p", oneExport);
  write(root, "tools/p/api-report/index.d.ts", oneExport);

  updateApiReports(root);

  expect(existsSync(join(root, "tools/p/api-report"))).toBe(false);
});

test("a private unit passes the check", () => {
  const root = repository();
  unit(root, "tools/p", { name: "@fixture/p", private: true });
  build(root, "tools/p", oneExport);
  const base = commit(root);

  expect(checkApiReports(root, base)).toEqual([]);
});

test("the check reads no committed report: a hand-edited one is Drift's to catch", () => {
  const root = repository();
  const base = dropExportSinceBase(root);
  changeset(root, "remove-b", "@fixture/a");
  write(root, "packages/a/api-report/index.d.ts", "export declare const edited: 1;\n");

  expect(checkApiReports(root, base)).toEqual([]);
});

/** Commits `@fixture/a`, built and reported, with the peers `manifest` gives it, as the base. */
function peersAtBase(root: string, manifest: Omit<Manifest, "name">): string {
  unit(root, "tools/a", { name: "@fixture/a", ...manifest });
  build(root, "tools/a", oneExport);
  updateApiReports(root);
  return commit(root);
}

test("a peer moved since the base with no changeset for its unit fails the check", () => {
  const root = repository();
  const base = peersAtBase(root, { peerDependencies: { oxlint: "1.88.0" } });

  unit(root, "tools/a", { name: "@fixture/a", peerDependencies: { oxlint: "1.89.0" } });

  expect(checkApiReports(root, base)).toEqual([
    { unit: "@fixture/a", reason: "peers-no-changeset" },
  ]);
});

test("a changeset for its unit covers a moved peer", () => {
  const root = repository();
  const base = peersAtBase(root, { peerDependencies: { oxlint: "1.88.0" } });

  unit(root, "tools/a", { name: "@fixture/a", peerDependencies: { oxlint: "1.89.0" } });
  changeset(root, "oxlint", "@fixture/a");

  expect(checkApiReports(root, base)).toEqual([]);
});

test("a peer turned from optional to required needs a changeset", () => {
  const root = repository();
  const peerDependencies = { oxlint: "1.88.0" };
  const base = peersAtBase(root, {
    peerDependencies,
    peerDependenciesMeta: { oxlint: { optional: true } },
  });

  unit(root, "tools/a", { name: "@fixture/a", peerDependencies });

  expect(checkApiReports(root, base)).toEqual([
    { unit: "@fixture/a", reason: "peers-no-changeset" },
  ]);
});

/** The manifest of a public unit with no build script, such as a JSON preset, that peers on `oxlint`. */
function presetManifest(oxlint: string): string {
  return JSON.stringify({ name: "@fixture/preset", peerDependencies: { oxlint } });
}

test("a public unit with no build script fails the check when a peer moves", () => {
  const root = repository();
  write(root, "tools/preset/package.json", presetManifest("1.88.0"));
  const base = commit(root);

  write(root, "tools/preset/package.json", presetManifest("1.89.0"));

  expect(checkApiReports(root, base)).toEqual([
    { unit: "@fixture/preset", reason: "peers-no-changeset" },
  ]);
});

test("a private unit passes the check when a peer moves", () => {
  const root = repository();
  unit(root, "tools/p", {
    name: "@fixture/p",
    private: true,
    peerDependencies: { oxlint: "1.88.0" },
  });
  const base = commit(root);

  unit(root, "tools/p", {
    name: "@fixture/p",
    private: true,
    peerDependencies: { oxlint: "1.89.0" },
  });

  expect(checkApiReports(root, base)).toEqual([]);
});

/** The message `run` fails with. */
function failure(run: () => void): string {
  try {
    run();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("the call did not fail");
}

test.each([
  ["no name", "{}", "name"],
  ["a private that is no boolean", '{ "name": "@fixture/a", "private": "yes" }', "private"],
  ["scripts that are no object", '{ "name": "@fixture/a", "scripts": "vp pack" }', "scripts"],
  [
    "a build script that is no string",
    '{ "name": "@fixture/a", "scripts": { "build": 1 } }',
    "scripts.build",
  ],
])(
  "a manifest with %s fails both calls, naming the file and the field",
  (_case, manifest, field) => {
    const root = repository();
    write(root, "packages/a/package.json", manifest);
    const base = commit(root);

    for (const message of [
      failure(() => checkApiReports(root, base)),
      failure(() => updateApiReports(root)),
    ]) {
      expect(message).toContain("packages/a/package.json");
      expect(message).toContain(field);
    }
  },
);

test("a manifest at the base that is malformed fails the check, naming the commit and the field", () => {
  const root = repository();
  write(root, "packages/a/package.json", '{ "name": "@fixture/a", "private": "yes" }');
  const base = commit(root);
  unit(root, "packages/a", { name: "@fixture/a" });

  const message = failure(() => checkApiReports(root, base));

  expect(message).toContain(`${base}:packages/a/package.json`);
  expect(message).toContain("private");
});

test("a changeset opens with **Breaking:** when it is a major bump or holds that paragraph", () => {
  const root = repository();
  write(root, ".changeset/ok.md", `${frontmatter("minor")}**Breaking:** a change.\n`);
  write(root, ".changeset/plain.md", `${frontmatter("patch")}A fix.\n`);
  write(root, ".changeset/late.md", `${frontmatter("minor")}Intro.\n\n**Breaking:** a change.\n`);
  write(root, ".changeset/major.md", `${frontmatter("major")}A change.\n`);

  expect(breakingNotFirst(root)).toEqual([".changeset/late.md", ".changeset/major.md"]);
});
