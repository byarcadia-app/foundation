// `bascripts store listing`: the Listing in `store/listing/` against the editable version in App Store
// Connect. No flag plans, `--check` exits 1 on drift, `--pull` writes the Listing, `--confirm` applies
// and `--stats` prints the Listing's numbers, offline.

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

import * as z from "zod/mini";

import { appIdOf } from "#src/store/app.ts";
import {
  PLATFORM,
  readEditableVersion,
  runFlow,
  runOffline,
  type Tools,
  type Version,
} from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { withDefault } from "#src/store/defaults.ts";
import { Refusal, shownPath, uncommittedEdits } from "#src/store/script.ts";

import {
  checkListing,
  type Finding,
  formatFinding,
  LISTING,
  localesIn,
  parseFile,
  readSettings,
  versionDirectories,
} from "./rules.ts";
import { formatStats, listingStats } from "./stats.ts";
import { applyListing, type Aim, type Site } from "./write.ts";

const USAGE =
  "usage: bascripts store listing [--check | --confirm | --pull | --stats | --offline] [--listing <dir>] [--app <id>]";

const pulledSchema = z.object({
  version: z.string(),
  versionId: z.string(),
  locales: z.array(z.string()).check(z.minLength(1)),
});
const validatedSchema = z.object({
  issues: z.array(
    z.object({
      file: z.string(),
      locale: z.optional(z.string()),
      field: z.optional(z.string()),
      severity: z.string(),
      message: z.string(),
    }),
  ),
  valid: z.boolean(),
});
/** One field of asc's plan: `from` is the store's value and `to` the listing's, each absent when empty. */
type PlannedField = {
  locale: string;
  field: string;
  from?: string | undefined;
  to?: string | undefined;
};
const plannedSchema: z.ZodMiniType<PlannedField> = z.object({
  locale: z.string(),
  field: z.string(),
  from: z.optional(z.string()),
  to: z.optional(z.string()),
});
/** `metadata plan` prints its review envelope around the plan itself, with `apiCalls` left out when empty. */
type Planned = {
  planHash: string;
  plan: {
    version: string;
    versionId: string;
    adds: PlannedField[];
    updates: PlannedField[];
    deletes: PlannedField[];
    apiCalls: { operation: string; scope: string; count: number }[];
  };
};
const planSchema: z.ZodMiniType<Planned> = z.object({
  planHash: z.string(),
  plan: z.object({
    version: z.string(),
    versionId: z.string(),
    adds: z.array(plannedSchema),
    updates: z.array(plannedSchema),
    deletes: z.array(plannedSchema),
    apiCalls: withDefault(
      z.array(z.object({ operation: z.string(), scope: z.string(), count: z.number() })),
      [],
    ),
  }),
});
export type Options = {
  pull: boolean;
  stats: boolean;
  check: boolean;
  confirm: boolean;
  offline: boolean;
  listing: string | undefined;
  app: string | undefined;
};
/** One field that differs: the store's value and the listing's, null when empty; `gone` when the listing has no file for the locale. */
export type Drift = {
  locale: string;
  field: string;
  store: string | null;
  listing: string | null;
  gone: boolean;
};

function fail(message: string): never {
  throw new Refusal(message);
}

export function parseOptions(argv: string[]): Options {
  let values: {
    pull?: boolean;
    stats?: boolean;
    check?: boolean;
    confirm?: boolean;
    offline?: boolean;
    listing?: string;
    app?: string;
  };
  try {
    ({ values } = parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: {
        pull: { type: "boolean" },
        stats: { type: "boolean" },
        check: { type: "boolean" },
        confirm: { type: "boolean" },
        offline: { type: "boolean" },
        listing: { type: "string" },
        app: { type: "string" },
      },
    }));
  } catch (error) {
    fail(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
  if ([values.pull, values.stats, values.check, values.confirm].filter(Boolean).length > 1) {
    fail(
      `--check reads, --confirm writes, --pull overwrites the listing and --stats prints its numbers; pass one — ${USAGE}`,
    );
  }
  if (values.offline === true && (values.pull || values.stats || values.check || values.confirm)) {
    fail(
      `--offline runs the offline rules and reads no store: it cannot be combined with --check, --confirm, --pull or --stats — ${USAGE}`,
    );
  }
  return {
    pull: values.pull ?? false,
    stats: values.stats ?? false,
    check: values.check ?? false,
    confirm: values.confirm ?? false,
    offline: values.offline ?? false,
    listing: values.listing,
    app: values.app,
  };
}

/**
 * Why `version`'s listing cannot be pulled into a listing whose version directories are
 * `directories`; null when it can. The first pull, into no version directory, creates it.
 */
export function versionDirectoryRefusal(
  version: string,
  directories: string[],
  listing: string,
): string | null {
  if (directories.length === 0 || directories.includes(version)) {
    return null;
  }
  const from = directories.length === 1 ? directories[0] : `<one of ${directories.join(", ")}>`;
  return `the editable version is ${version} and the listing has no version/${version}; a new release is a rename: git mv ${listing}/version/${from} ${listing}/version/${version}`;
}

const asDrift = (items: PlannedField[], gone: boolean): Drift[] =>
  items.map(({ locale, field, from, to }) => ({
    locale,
    field,
    store: from ?? null,
    listing: to ?? null,
    gone,
  }));

/** The plan's fields as drift, by locale; a deleted field is `gone` when the listing holds no file for its locale. */
export function driftOf(
  plan: Pick<Planned["plan"], "adds" | "updates" | "deletes">,
  held: string[],
): Drift[] {
  return [
    ...asDrift(plan.adds, false),
    ...asDrift(plan.updates, false),
    ...plan.deletes.flatMap((item) => asDrift([item], !held.includes(item.locale))),
  ].toSorted((a, b) => a.locale.localeCompare(b.locale));
}

/** The Listing's brand, or the app id when the settings cannot be read: the offline findings already say why. */
function brandOf(listing: string, app: string): string {
  const read = readSettings(listing);
  return "data" in read ? read.data.brand : app;
}

/** `text` on one line, cut after 60 characters: a description is long, and the whole of it is in the file. */
function clip(text: string): string {
  const characters = Array.from(text.replace(/\s+/g, " ").trim());
  return characters.length > 60 ? `${characters.slice(0, 60).join("")}…` : characters.join("");
}

const quoted = (value: string | null): string => (value === null ? "empty" : `\`${clip(value)}\``);

export function describeDrift({ locale, field, store, listing, gone }: Drift): string {
  return `${locale} · ${field} — store ${quoted(store)}, listing ${gone ? `has no ${locale}` : quoted(listing)}`;
}

function printFindings(findings: Finding[], by: string): void {
  if (findings.length > 0) {
    console.error(
      `store listing — ${findings.length} finding(s) by ${by}:\n  ${findings.map(formatFinding).join("\n  ")}`,
    );
  }
}

/** `listing` against the rules, every finding printed. How many there are. */
function ruleFindings(listing: string): number {
  const findings = checkListing(listing);
  printFindings(findings, "the listing's rules");
  return findings.length;
}

/**
 * `listing` against the rules, then against `asc metadata validate` with its URL checks, every
 * finding printed. How many there are.
 */
function offlineFindings(asc: Asc, listing: string, shown: string): number {
  // Printed before asc runs, so an asc that fails does not hide them.
  const ruled = ruleFindings(listing);
  asc.requirePinned();
  const validated = asc.report(
    ["metadata", "validate", "--dir", listing, "--check-urls"],
    validatedSchema,
  );
  // asc's warnings count: a dead URL and a support URL at the site root are both warnings.
  const found = validated.issues.map((issue): Finding => ({
    file: issue.locale ?? relative(listing, resolve(issue.file)),
    field: issue.field ?? "(file)",
    rule: "asc",
    detail: `${issue.message} (${issue.severity})`,
  }));
  // asc's own verdict stands even when its issues do not say why.
  if (!validated.valid && found.length === 0) {
    found.push({
      file: shown,
      field: "(listing)",
      rule: "asc",
      detail: "not valid, with no issue named",
    });
  }
  printFindings(found, "asc metadata validate");
  if (ruled + found.length === 0) {
    console.log(
      `store listing — ${shown} keeps every rule, and asc metadata validate finds nothing.`,
    );
  }
  return ruled + found.length;
}

/** The app's one editable version, or the run ends. Its directory, when the listing has one, is named after it. */
function editableTarget({ asc, listing, shown }: Site, app: string): Version {
  const version = readEditableVersion(asc, app);
  const refusal = versionDirectoryRefusal(
    version.attributes.versionString,
    versionDirectories(listing),
    shown,
  );
  if (refusal !== null) {
    fail(refusal);
  }
  return version;
}

/**
 * `asc metadata plan` for `version`, its review artifact written under `work`: an apply given the
 * same review directory writes this plan and no other.
 */
function readPlan({ asc, listing }: Site, { app, version }: Aim, work: string): Planned {
  const planned = asc.json(
    [
      "metadata",
      "plan",
      "--app",
      app,
      "--version",
      version.attributes.versionString,
      "--platform",
      PLATFORM,
      "--dir",
      listing,
      "--review-dir",
      join(work, "review"),
    ],
    planSchema,
    work,
  );
  if (planned.plan.versionId !== version.id) {
    fail(
      `asc planned version ${planned.plan.version} (${planned.plan.versionId}), not the editable ${version.attributes.versionString} (${version.id})`,
    );
  }
  return planned;
}

type Assessed = {
  drift: Drift[];
  refusals: string[];
  app: string;
  version: Version;
  name: string;
  planHash: string;
};

/** The editable version's plan for the app `appOption` or `eas.json` names: every drift and refusal, printed. */
function assess(site: Site, work: string, appOption: string | undefined): Assessed {
  const { root, listing, shown } = site;
  const app = appIdOf(appOption, root);
  const version = editableTarget(site, app);
  const { planHash, plan } = readPlan(site, { app, version }, work);
  const held = [
    ...localesIn(join(listing, "app-info")),
    ...localesIn(join(listing, "version", plan.version)),
  ];
  const drift = driftOf(plan, held);
  if (drift.length === 0) {
    console.log(`store listing — ${shown} matches App Store Connect's ${plan.version}.`);
  } else {
    console.log(
      `store listing — ${shown} drifts from App Store Connect's ${plan.version} in ${drift.length} field(s):`,
    );
    for (const entry of drift) {
      console.log(`  ${describeDrift(entry)}`);
    }
    const calls = plan.apiCalls.map((call) => `${call.operation} ×${call.count} (${call.scope})`);
    const total = plan.apiCalls.reduce((sum, call) => sum + call.count, 0);
    console.log(`  an apply makes ${total} call(s): ${calls.join(", ")}`);
  }
  // Without --allow-deletes a remote locale the listing lacks is still planned as deletes, which an
  // apply then refuses. The locale is the owner's to remove.
  const gone = [...new Set(drift.filter((entry) => entry.gone).map((entry) => entry.locale))];
  const refusals = gone.map(
    (locale) =>
      `${locale} is in App Store Connect and not in the listing; this script never deletes a locale: remove it in App Store Connect`,
  );
  for (const refusal of refusals) {
    console.error(`store listing — ${refusal}`);
  }
  return { drift, refusals, app, version, name: brandOf(listing, app), planHash };
}

function pull({ asc, root, listing, shown }: Site, appOption: string | undefined): void {
  // asc overwrites every file it pulls, and git holds the only other copy of an edit. The files
  // beside app-info/ and version/ are the repo's own, and a pull leaves them alone.
  const edits = uncommittedEdits(
    listing,
    [join(listing, "app-info"), join(listing, "version")],
    shown,
  );
  if (edits.length > 0) {
    fail(
      `${shown} holds uncommitted edits a pull would overwrite; commit or discard them first:\n  ${edits.join("\n  ")}`,
    );
  }
  const app = appIdOf(appOption, root);

  asc.requirePinned();
  const { id, attributes } = editableTarget({ asc, root, listing, shown }, app);

  // Without --version asc picks for itself, the live version last, so the editable one is always named.
  const pulled = asc.json(
    [
      "metadata",
      "pull",
      "--app",
      app,
      "--version",
      attributes.versionString,
      "--platform",
      PLATFORM,
      "--dir",
      listing,
      "--force",
    ],
    pulledSchema,
  );
  // The files are written by now. app-info/ and version/ were clean before the pull, so git restores
  // them whole; the files beside them may hold uncommitted edits, so the restore leaves them out.
  const written = `${shown}/app-info ${shown}/version`;
  const restore = `bring back the commit: git restore ${written} && git clean -fd ${written}`;
  if (pulled.versionId !== id) {
    fail(
      `asc pulled version ${pulled.version} (${pulled.versionId}), not the editable ${attributes.versionString} (${id}); ${restore}`,
    );
  }
  // asc writes each file on one line. One field per line, as oxfmt formats it, keeps a pull's diff to
  // the fields App Store Connect changed.
  for (const dir of ["app-info", `version/${pulled.version}`]) {
    for (const locale of localesIn(join(listing, dir))) {
      const file = `${dir}/${locale}.json`;
      const read = parseFile({ dir: listing, file }, z.json(), "format");
      if ("findings" in read) {
        fail(
          `asc wrote a file that is not JSON: ${read.findings.map(formatFinding).join("; ")}; ${restore}`,
        );
      }
      writeFileSync(join(listing, file), `${JSON.stringify(read.data, null, 2)}\n`);
    }
  }
  console.log(
    `store listing — pulled ${pulled.version}'s listing in ${pulled.locales.length} locales into ${shown}; read it with \`git diff --word-diff\``,
  );
}

/** The Listing's numbers as markdown tables; no `asc`. */
function printStats({ listing, shown }: Site): void {
  try {
    console.log(formatStats(listingStats(listing)).trimEnd());
  } catch (error) {
    fail(`${shown}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/** `argv` run on the Consumer App at `root`: its `store/listing/`, or the directory `--listing` names. */
export async function main(argv: string[], { asc, terminal }: Tools, root: string): Promise<void> {
  const options = parseOptions(argv);
  const listing = resolve(options.listing ?? join(root, LISTING));
  const shown = shownPath(root, listing);
  const site: Site = { asc, root, listing, shown };
  if (options.stats) {
    printStats(site);
    return;
  }
  if (options.offline) {
    runOffline({
      shown,
      offline: () => {
        const found = ruleFindings(listing);
        if (found === 0) {
          console.log(`store listing — ${shown} keeps every rule.`);
        }
        return found;
      },
    });
    return;
  }
  if (options.pull) {
    pull(site, options.app);
    return;
  }

  // The plan's review artifact, and a failed apply's report, live in `work` for the run, made once
  // the offline checks pass; a failed apply keeps it.
  const run: { work?: string; keep: boolean } = { keep: false };
  try {
    await runFlow(
      options,
      {
        name: "store listing",
        shown,
        drift: "drifting field(s)",
        offline: () => offlineFindings(asc, listing, shown),
        assess: () => {
          const work = mkdtempSync(join(tmpdir(), "store-listing-"));
          run.work = work;
          const { drift, refusals, app, version, name, planHash } = assess(site, work, options.app);
          return {
            drift: drift.length,
            refusals: refusals.length,
            target: { name, id: app, version: version.attributes.versionString },
            apply: () => {
              run.keep = true;
              applyListing(site, { app, version }, { work, planHash });
              run.keep = false;
            },
          };
        },
      },
      terminal,
    );
  } finally {
    if (run.work !== undefined && !run.keep) {
      rmSync(run.work, { recursive: true, force: true });
    }
  }
}
