// The Listing's rules, offline: Blocked terms, the name, Apple's limits, locales and Tracked keywords,
// held to `listing.json`. A field absent from a file is not written yet and breaks no rule.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import * as z from "zod/mini";

export const LISTING = "store/listing";
export const BLOCKED_TERMS = "blocked-terms.txt";
export const TRACKED_KEYWORDS = "tracked-keywords.json";
export const SETTINGS = "listing.json";

// Apple's limits: the keyword field counts bytes, every other field characters (App Store Connect
// Help → Platform version information, App information).
export const LIMITS = {
  name: 30,
  subtitle: 30,
  keywords: 100,
  promotionalText: 170,
  description: 4000,
  whatsNew: 4000,
} as const;

export type Field = keyof typeof LIMITS;

/** How much of its limit a field uses: bytes for the keyword field, characters for the rest. */
export function measure(field: Field, value: string | null | undefined): number {
  if (!value) {
    return 0;
  }
  return field === "keywords" ? Buffer.byteLength(value, "utf8") : Array.from(value).length;
}

/** The Listing's settings: the brand its name opens with and each locale it holds. */
export type Settings = { brand: string; locales: string[] };

const settingsSchema: z.ZodMiniType<Settings> = z.strictObject({
  brand: z.string().check(z.minLength(1)),
  locales: z
    .array(
      z
        .string()
        .check(z.regex(/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/, "a locale is Apple's code, e.g. en-US")),
    )
    .check(z.minLength(1, "names at least one locale")),
});

// The fields `asc metadata` reads and writes. A field empty in App Store Connect is absent from
// its file, and `null` clears one of the three asc lets a file clear: subtitle, privacyPolicyUrl,
// promotionalText.
const optionalText = z.nullish(z.string());
type OptionalText = string | null | undefined;

export type AppInfo = {
  name?: OptionalText;
  subtitle?: OptionalText;
  privacyPolicyUrl?: OptionalText;
  privacyChoicesUrl?: OptionalText;
  privacyPolicyText?: OptionalText;
};
export type VersionFields = {
  description?: OptionalText;
  keywords?: OptionalText;
  marketingUrl?: OptionalText;
  promotionalText?: OptionalText;
  supportUrl?: OptionalText;
  whatsNew?: OptionalText;
};

export const appInfoSchema: z.ZodMiniType<AppInfo> = z.strictObject({
  name: optionalText,
  subtitle: optionalText,
  privacyPolicyUrl: optionalText,
  privacyChoicesUrl: optionalText,
  privacyPolicyText: optionalText,
});
export const versionSchema: z.ZodMiniType<VersionFields> = z.strictObject({
  description: optionalText,
  keywords: optionalText,
  marketingUrl: optionalText,
  promotionalText: optionalText,
  supportUrl: optionalText,
  whatsNew: optionalText,
});

// The keywords Astro follows, by Astro's two-letter store code (GLOSSARY.md → Tracked keyword).
const trackedKeywordsSchema = z.record(
  z.string().check(z.regex(/^[a-z]{2}$/, "a store is Astro's two-letter code, e.g. us")),
  z.array(z.string().check(z.trim(), z.minLength(1, "a keyword is not empty"))),
);

export type Rule =
  | "blocked term"
  | "blocked terms"
  | "name"
  | "limit"
  | "locales"
  | "layout"
  | "format"
  | "tracked keywords"
  | "settings"
  | "asc";
/** What breaks a rule: `file` is the path under the Listing, `field` the entry inside it. */
export type Finding = { file: string; field: string; rule: Rule; detail: string };

/** `text` in lower case, without diacritics, every run of what is not a letter or digit one space. */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/ß/g, "ss")
    .replace(/[øð]/g, "o")
    .replace(/đ/g, "d")
    .replace(/æ/g, "ae")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// A term ends in `$` to match a whole word only: `AR$` is the word AR, not the start of `Arc`.
const WHOLE_WORD = "$";

/** `term` without its whole-word marker, and whether it carried one. */
function unmarked(term: string): { stem: string; whole: boolean } {
  const whole = term.endsWith(WHOLE_WORD);
  return { stem: whole ? term.slice(0, -WHOLE_WORD.length) : term, whole };
}

/**
 * The terms `text` carries, each from the start of a word: a stem catches its inflections, and a
 * short one does not hit the middle of an unrelated word. A term that ends in `$` is a whole word.
 */
export function blockedTermsIn(text: string, terms: string[]): string[] {
  const folded = ` ${fold(text)} `;
  return terms.filter((term) => {
    const { stem, whole } = unmarked(term);
    return folded.includes(whole ? ` ${fold(stem)} ` : ` ${fold(stem)}`);
  });
}

// A term that opens with `indexed:` is checked only in the fields the App Store's search indexes,
// so the description may still name it, as a "Not affiliated with" line must.
const INDEXED_ONLY = "indexed:";
const INDEXED_FIELDS: ReadonlySet<string> = new Set(["name", "subtitle", "keywords"]);

/** `line` without its `indexed:` scope, and whether it carried one. */
function scoped(line: string): { term: string; indexedOnly: boolean } {
  const indexedOnly = line.startsWith(INDEXED_ONLY);
  return { term: indexedOnly ? line.slice(INDEXED_ONLY.length).trim() : line, indexedOnly };
}

// A term that folds to nothing is inside every text.
const holdsNothing = (line: string): boolean => fold(unmarked(scoped(line).term).stem) === "";

/** `term`, and the words of `text` it sits in as written, so a match inside an unrelated word shows. */
function describeMatch(text: string, term: string): string {
  const { stem, whole } = unmarked(term);
  const folded = fold(stem);
  if (whole || folded.includes(" ")) {
    return `\`${stem}\``;
  }
  const words = new Set(
    text
      .normalize("NFC")
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => fold(word).startsWith(folded)),
  );
  if (words.size === 0) {
    return `\`${stem}\``;
  }
  return `\`${stem}\` in ${[...words].map((word) => `\`${word}\``).join(", ")}`;
}

/** A finding per blocked term in each field of `values`. */
function blockedTerms(
  file: string,
  values: Record<string, string | null | undefined>,
  terms: string[],
): Finding[] {
  return Object.entries(values).flatMap(([name, value]) => {
    if (!value) {
      return [];
    }
    const applies = terms.flatMap((line) => {
      const { term, indexedOnly } = scoped(line);
      return indexedOnly && !INDEXED_FIELDS.has(name) ? [] : [term];
    });
    return blockedTermsIn(value, applies).map((term): Finding => ({
      file,
      field: name,
      rule: "blocked term",
      detail: describeMatch(value, term),
    }));
  });
}

/** The name is the brand, alone or followed by `: <phrase>`, in 30 characters (ADR 0012). */
export function checkName(file: string, name: string | null | undefined, brand: string): Finding[] {
  if (name === undefined || name === null) {
    return [];
  }
  const wanted = `\`${brand}\` or \`${brand}: <phrase>\``;
  const finding = (detail: string): Finding[] => [{ file, field: "name", rule: "name", detail }];
  const phrase = name.startsWith(`${brand}: `) ? name.slice(`${brand}: `.length) : "";
  const isPhrase = phrase === phrase.trim() && /[\p{L}\p{N}]/u.test(phrase);
  if (name !== brand && !isPhrase) {
    return finding(`\`${name}\` is not ${wanted}`);
  }
  const length = measure("name", name);
  return length > LIMITS.name
    ? finding(`\`${name}\` is ${length} characters; the limit is ${LIMITS.name}`)
    : [];
}

/** A finding per field of `fields` that runs over its limit. */
function checkLimits(
  file: string,
  values: Record<string, string | null | undefined>,
  fields: Field[],
): Finding[] {
  return fields.flatMap((field): Finding[] => {
    const used = measure(field, values[field]);
    if (used <= LIMITS[field]) {
      return [];
    }
    const unit = field === "keywords" ? "bytes" : "characters";
    return [
      { file, field, rule: "limit", detail: `${used} ${unit}; the limit is ${LIMITS[field]}` },
    ];
  });
}

/** The subtitle's limit and the blocked terms of the app's fields in `file`. */
export function checkAppInfo(file: string, info: AppInfo, terms: string[]): Finding[] {
  return [
    ...checkLimits(file, info, ["subtitle"]),
    ...blockedTerms(file, { name: info.name, subtitle: info.subtitle }, terms),
  ];
}

/** The limits and the blocked terms of the version's fields in `file`. */
export function checkVersion(file: string, fields: VersionFields, terms: string[]): Finding[] {
  const { keywords, promotionalText, description, whatsNew } = fields;
  return [
    ...checkLimits(file, fields, ["keywords", "promotionalText", "description", "whatsNew"]),
    ...blockedTerms(file, { keywords, promotionalText, description, whatsNew }, terms),
  ];
}

/** The settings' locales against the ones `found` in `directory` of the Listing, as file names. */
export function checkLocales(found: string[], directory: string, settings: Settings): Finding[] {
  const finding = (locale: string, detail: string): Finding => ({
    file: `${directory}/${locale}.json`,
    field: "(file)",
    rule: "locales",
    detail,
  });
  return [
    ...settings.locales
      .filter((locale) => !found.includes(locale))
      .map((locale) => finding(locale, "missing")),
    ...found
      .filter((locale) => !settings.locales.includes(locale))
      .map((locale) => finding(locale, `not a locale of ${SETTINGS}`)),
  ];
}

/** A finding per zod issue, its field the path to the entry. */
function issueFindings(file: string, rule: Rule, issues: z.core.$ZodIssue[]): Finding[] {
  return issues.map((issue) => ({
    file,
    field: issue.path.join(".") || "(file)",
    rule,
    detail: issue.message,
  }));
}

export function formatFinding({ file, field, rule, detail }: Finding): string {
  return `${file} · ${field} — ${rule}: ${detail}`;
}

function readJson(path: string): { raw: unknown } | { error: string } {
  try {
    const raw: unknown = JSON.parse(readFileSync(path, "utf8"));
    return { raw };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
}

/** A file of the Listing: `file` is its path under `dir`. */
export type Located = { dir: string; file: string };

/** The file parsed through `schema`, or the findings under `rule` that say why it cannot be. */
export function parseFile<T>(
  { dir, file }: Located,
  schema: z.ZodMiniType<T>,
  rule: Rule,
): { data: T } | { findings: Finding[] } {
  const read = readJson(join(dir, file));
  if ("error" in read) {
    return { findings: [{ file, field: "(file)", rule, detail: read.error }] };
  }
  const parsed = schema.safeParse(read.raw);
  return parsed.success
    ? { data: parsed.data }
    : { findings: issueFindings(file, rule, parsed.error.issues) };
}

/** The version directories of the Listing in `dir`, by version string. */
export function versionDirectories(dir: string): string[] {
  const versions = join(dir, "version");
  if (!existsSync(versions)) {
    return [];
  }
  return readdirSync(versions, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .toSorted();
}

/** The locales `dir` holds a file for, by file name. */
export function localesIn(dir: string): string[] {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .toSorted();
}

function readBlockedTerms(dir: string): { terms: string[]; findings: Finding[] } {
  const path = join(dir, BLOCKED_TERMS);
  const finding = (detail: string): Finding => ({
    file: BLOCKED_TERMS,
    field: "(file)",
    rule: "blocked terms",
    detail,
  });
  if (!existsSync(path)) {
    return { terms: [], findings: [finding("missing; one term per line")] };
  }
  const lines = readFileSync(path, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const findings = lines
    .filter(holdsNothing)
    .map((line) => finding(`\`${line}\` holds no letter or digit`));
  return {
    terms: lines.filter((line) => !holdsNothing(line)),
    findings: lines.length === 0 ? [finding("holds no term")] : findings,
  };
}

function readTrackedKeywords(dir: string): Finding[] {
  if (!existsSync(join(dir, TRACKED_KEYWORDS))) {
    return [
      { file: TRACKED_KEYWORDS, field: "(file)", rule: "tracked keywords", detail: "missing" },
    ];
  }
  const parsed = parseFile(
    { dir, file: TRACKED_KEYWORDS },
    trackedKeywordsSchema,
    "tracked keywords",
  );
  return "findings" in parsed ? parsed.findings : [];
}

/** The settings of the Listing in `dir`, or the findings that say why they cannot be read. */
export function readSettings(dir: string): { data: Settings } | { findings: Finding[] } {
  if (!existsSync(join(dir, SETTINGS))) {
    return { findings: [{ file: SETTINGS, field: "(file)", rule: "settings", detail: "missing" }] };
  }
  return parseFile({ dir, file: SETTINGS }, settingsSchema, "settings");
}

/** The settings of the Listing in `dir`; throws, naming each finding, when they cannot be read. */
export function loadSettings(dir: string): Settings {
  const read = readSettings(dir);
  if ("findings" in read) {
    throw new Error(
      `the Listing's settings do not hold:\n  ${read.findings.map(formatFinding).join("\n  ")}`,
    );
  }
  return read.data;
}

/** Every finding the Listing in `dir` holds against the rules, offline. */
export function checkListing(dir: string): Finding[] {
  const { terms, findings } = readBlockedTerms(dir);
  findings.push(...readTrackedKeywords(dir));
  const read = readSettings(dir);
  if ("findings" in read) {
    return [...findings, ...read.findings];
  }
  const settings = read.data;

  const appInfo = localesIn(join(dir, "app-info"));
  findings.push(...checkLocales(appInfo, "app-info", settings));
  for (const locale of appInfo) {
    const file = `app-info/${locale}.json`;
    const parsed = parseFile({ dir, file }, appInfoSchema, "format");
    findings.push(
      ...("data" in parsed
        ? [
            ...checkName(file, parsed.data.name, settings.brand),
            ...checkAppInfo(file, parsed.data, terms),
          ]
        : parsed.findings),
    );
  }

  const versions = versionDirectories(dir);
  if (versions.length === 0) {
    findings.push({
      file: "version",
      field: "(directory)",
      rule: "layout",
      detail: "no version directory; it is named by the version string, e.g. 1.0.0",
    });
  }
  for (const version of versions) {
    const locales = localesIn(join(dir, "version", version));
    findings.push(...checkLocales(locales, `version/${version}`, settings));
    for (const locale of locales) {
      const file = `version/${version}/${locale}.json`;
      const parsed = parseFile({ dir, file }, versionSchema, "format");
      findings.push(
        ...("data" in parsed ? checkVersion(file, parsed.data, terms) : parsed.findings),
      );
    }
  }
  return findings;
}
