// `bascripts store status`: what App Store Connect still misses before App Review, exit 1 if anything.
// Screenshots come from the placements: `asc validate` checks only the primary locale, not every one.

import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

import * as z from "zod/mini";

import { appIdOf } from "#src/store/app.ts";
import { PLATFORM, readRelease, type Tools } from "#src/store/apply.ts";
import type { Asc } from "#src/store/asc.ts";
import { LISTING, loadSettings, SETTINGS } from "#src/store/listing/rules.ts";
import { Refusal } from "#src/store/script.ts";
import { refDataSchema, SETS, slotKey, slotsOf } from "#src/store/shots/plan.ts";
import { type Localization, readLocalizations, readPlacements } from "#src/store/shots/read.ts";

const USAGE = "usage: bascripts store status [--listing <dir>] [--app <id>]";

const reportSchema = z.object({
  checks: z.array(
    z.object({
      id: z.string(),
      severity: z.enum(["error", "warning", "info"]),
      message: z.string(),
      locale: z.optional(z.string()),
      field: z.optional(z.string()),
    }),
  ),
});
type Check = z.infer<typeof reportSchema>["checks"][number];

// What asc only warns of and App Review does not pass an app without. A privacy policy address is
// every app's (Guideline 5.1.1), a Terms of Use link every subscription app's (3.1.2).
const REQUIRED_WARNINGS = [
  "metadata.recommended.privacy_policy_url",
  "legal.format.privacy_policy_url",
  "legal.subscription.terms_of_use_link",
  "metadata.required.app_info_localizations",
  "metadata.required.whats_new",
  "iap.review_readiness.needs_attention",
  "subscriptions.review_readiness.needs_attention",
  "subscriptions.diagnostics.",
];

/** What no public API tells, so a person checks it for every release. */
const byHandAlways = (app: string): string[] => [
  `App Privacy: the answers are published, https://appstoreconnect.apple.com/apps/${app}/appPrivacy`,
  "agreements: the Paid Apps agreement, tax and banking are active, if the app sells anything",
  "iPad screenshots, if the build runs on iPad",
];

type Findings = { missing: string[]; byHand: string[]; warnings: number };

function lineOf({ locale, field, message }: Check): string {
  const where = [locale, field].filter((part) => part !== undefined && part !== "").join(" · ");
  return where === "" ? message : `${where} — ${message}`;
}

/** Whether `check` says nothing about what the run still has to report. */
function isLeftOut({ id }: Check, first: boolean): boolean {
  return (
    // Screenshot presence is read from the placements, and App Privacy is always listed by hand.
    id.startsWith("screenshots.required.") ||
    id === "privacy.publish_state.unverified" ||
    // The version is editable already; asc also reports one that waits for review.
    id === "version.state.editable" ||
    // A first release has no "what's new" to fill, whatever its number.
    (first && id === "metadata.required.whats_new")
  );
}

/** Each check of `asc validate` as missing, to check by hand, or a warning that is not counted. */
function classifyChecks(checks: Check[], first: boolean): Findings {
  const findings: Findings = { missing: [], byHand: [], warnings: 0 };
  for (const check of checks.filter((it) => !isLeftOut(it, first))) {
    if (/[._]unverified$/.test(check.id)) {
      findings.byHand.push(lineOf(check));
    } else if (
      check.id.endsWith(".review_readiness.needs_attention") &&
      check.message.endsWith(" is READY_TO_SUBMIT")
    ) {
      // Complete, and no public API says whether the version's submission holds it.
      findings.byHand.push(`${check.message}: add it to the version's submission`);
    } else if (
      check.severity === "error" ||
      REQUIRED_WARNINGS.some((id) => check.id.startsWith(id))
    ) {
      findings.missing.push(lineOf(check));
    } else if (check.severity === "warning") {
      findings.warnings += 1;
    }
  }
  return findings;
}

/** Each localization of the version without the screenshots every locale needs. */
function missingScreenshots(asc: Asc, localizations: Localization[]): string[] {
  const required = slotsOf(asc.json(["asset-library", "specs"], refDataSchema), SETS, () => false);
  return localizations.flatMap(({ id, attributes: { locale } }) => {
    const filled = new Set(readPlacements(asc, id).map(slotKey));
    return required
      .filter(({ slot }) => !filled.has(slotKey(slot)))
      .map(({ set }) => `${locale} · screenshots — no ${set.label} are placed`);
  });
}

/** The Listing's locales; none for an app that keeps no Listing and names no `--listing`. */
function listingLocales(listing: string | undefined, root: string): string[] {
  const dir = resolve(listing ?? join(root, LISTING));
  if (listing === undefined && !existsSync(join(dir, SETTINGS))) {
    return [];
  }
  try {
    return loadSettings(dir).locales;
  } catch (error) {
    throw new Refusal(error instanceof Error ? error.message : String(error));
  }
}

function parseOptions(argv: string[]): { listing?: string; app?: string } {
  try {
    return parseArgs({
      args: argv.filter((arg) => arg !== "--"),
      options: { listing: { type: "string" }, app: { type: "string" } },
    }).values;
  } catch (error) {
    throw new Refusal(`${error instanceof Error ? error.message : String(error)} — ${USAGE}`);
  }
}

function printList(title: string, lines: string[]): void {
  if (lines.length > 0) {
    console.log(`store status — ${title}:\n  ${lines.join("\n  ")}`);
  }
}

/** `argv` run on the Consumer App at `root`: what its app's editable version still misses. */
export async function main(argv: string[], { asc }: Tools, root: string): Promise<void> {
  const options = parseOptions(argv);
  // asc then refuses every request that would change App Store Connect.
  process.env.ASC_READ_ONLY = "1";
  const locales = listingLocales(options.listing, root);
  const app = appIdOf(options.app, root);
  asc.requirePinned();
  const { version, first } = readRelease(asc, app);
  const { versionString } = version.attributes;

  const { checks } = asc.report(
    ["validate", "--app", app, "--version-id", version.id, "--platform", PLATFORM],
    reportSchema,
  );
  const { missing, byHand, warnings } = classifyChecks(checks, first);
  const localizations = readLocalizations(asc, version.id);
  missing.push(...missingScreenshots(asc, localizations));
  for (const locale of locales) {
    if (!localizations.some(({ attributes }) => attributes.locale === locale)) {
      missing.push(`${locale} — in the Listing and not in App Store Connect's ${versionString}`);
    }
  }

  printList(`App Store Connect's ${versionString} still misses`, missing);
  printList("check by hand, asc cannot read these", [...byHandAlways(app), ...byHand]);
  if (warnings > 0) {
    console.log(
      `store status — ${warnings} warning(s) of asc are not counted: asc validate --app ${app} --version-id ${version.id}`,
    );
  }
  if (missing.length > 0) {
    throw new Refusal(`${missing.length} item(s) missing from ${versionString}`);
  }
  console.log(`store status — nothing asc reads is missing from ${versionString}.`);
}
