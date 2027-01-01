// A run of the installed oxlint over fixture files, to show which import an app's own config refuses.
// When two overrides match a file, oxlint keeps the last one's rule whole, so the config object alone
// would not show it.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";

import type { OxlintConfig, OxlintOverride } from "oxlint";
import { z } from "zod";

export { type Folders, folderProblems } from "./folders.ts";
export { type Routes, routeProblems } from "./routes.ts";

/** One import of a fixture file; `refused` is a part of the message oxlint refuses it with. */
export type Import = {
  readonly file: string;
  readonly from: string;
  /** The name it imports; `value` unless a pair takes only some names. */
  readonly name?: string;
  readonly refused?: string;
};

/** What oxlint said of one `Import`: `refusals` are the help texts of each refusal on its line. */
export type Verdict = {
  readonly import: Import;
  /** `${file} imports|may not import ${name} from ${from}`, fit for a test title. */
  readonly title: string;
  readonly refusals: readonly string[];
  /** Refused with a message that holds `refused`, or let through when `refused` is absent. */
  readonly ok: boolean;
};

type Refusal = { readonly file: string; readonly line: number; readonly help: string };

const Report = z.object({
  diagnostics: z.array(
    z.object({
      code: z.string(),
      help: z.string().optional(),
      filename: z.string(),
      labels: z.array(z.object({ span: z.object({ line: z.number() }) })),
    }),
  ),
});

const parseReport = (root: string, stdout: string): Refusal[] =>
  Report.parse(JSON.parse(stdout)).diagnostics.flatMap((diagnostic) => {
    const line = diagnostic.labels[0]?.span.line;

    return diagnostic.code === "eslint(no-restricted-imports)" && line !== undefined
      ? [
          {
            file: relative(root, resolve(root, diagnostic.filename)),
            line,
            help: diagnostic.help ?? "",
          },
        ]
      : [];
  });

const importsOnly = (overrides: readonly OxlintOverride[] | undefined): OxlintOverride[] =>
  (overrides ?? []).flatMap((override) => {
    const rule = override.rules?.["no-restricted-imports"];

    return rule === undefined
      ? []
      : [{ files: override.files, rules: { "no-restricted-imports": rule } }];
  });

// The oxlint the app installed, which this package takes as its peer.
const oxlintBin = (): string =>
  join(dirname(createRequire(import.meta.url).resolve("oxlint/package.json")), "bin", "oxlint");

const sourceOf = (entries: readonly Import[]): string =>
  entries
    .map(
      (entry, index) => `import { ${entry.name ?? "value"} as v${index} } from "${entry.from}";\n`,
    )
    .join("");

/**
 * Lints one fixture file for each import of `imports`, one import a line, with the
 * `no-restricted-imports` rule of `config`'s overrides alone, and tells for each whether oxlint
 * refused it as the entry says. A test asserts `ok`, or `refusals` for the message.
 */
export const lintImports = (
  config: Pick<OxlintConfig, "overrides">,
  imports: readonly Import[],
): Verdict[] => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "oxlint-layers-")));

  try {
    writeFileSync(
      join(root, ".oxlintrc.json"),
      JSON.stringify({ overrides: importsOnly(config.overrides) }),
    );

    for (const file of new Set(imports.map((entry) => entry.file))) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), sourceOf(imports.filter((entry) => entry.file === file)));
    }

    const run = spawnSync(
      process.execPath,
      [oxlintBin(), "-c", ".oxlintrc.json", "--disable-nested-config", "--format", "json", "."],
      { cwd: root, encoding: "utf8" },
    );

    if (run.error !== undefined || run.stdout === "") {
      throw new Error(`oxlint did not run: ${run.error?.message ?? run.stderr}`);
    }

    const refusals = parseReport(root, run.stdout);

    return imports.map((entry) => {
      const line = imports.filter((other) => other.file === entry.file).indexOf(entry) + 1;
      const helps = refusals
        .filter((refusal) => refusal.file === entry.file && refusal.line === line)
        .map((refusal) => refusal.help);

      return {
        import: entry,
        title: `${entry.file} ${entry.refused === undefined ? "imports" : "may not import"} ${entry.name ?? "value"} from ${entry.from}`,
        refusals: helps,
        ok:
          entry.refused === undefined
            ? helps.length === 0
            : helps.length === 1 && (helps[0]?.includes(entry.refused) ?? false),
      };
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};
