// The Listing's numbers, offline: how much of its limit each field of each locale uses, the words a
// locale repeats in its name, subtitle and keywords, and the keyword fields two locales share, as
// the markdown tables `bascripts store listing --stats` prints.

import { join } from "node:path";

import {
  appInfoSchema,
  type AppInfo,
  type Field,
  type Finding,
  formatFinding,
  LIMITS,
  loadSettings,
  localesIn,
  measure,
  parseFile,
  versionDirectories,
  type VersionFields,
  versionSchema,
} from "./rules.ts";

type Used = { used: number; limit: number };
export type Usage = { locale: string; fields: Record<Field, Used> };
export type Repeat = { locale: string; word: string; fields: ("name" | "subtitle" | "keywords")[] };
export type Stats = { version: string; usage: Usage[]; repeats: Repeat[]; identical: string[][] };

const wordsOf = (text: string | null | undefined): string[] =>
  (text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * The words of one locale that appear more than once in its name, subtitle and keywords, each with
 * the field of every appearance; two keyword terms that share a word count as a repeat too. Apple
 * indexes a word once, so a second copy spends the budget twice.
 */
function repeatsIn(
  locale: string,
  values: Partial<Record<Repeat["fields"][number], string | null | undefined>>,
): Repeat[] {
  const seen = new Map<string, Repeat["fields"]>();
  const fields = ["name", "subtitle", "keywords"] as const;
  for (const field of fields) {
    const terms = field === "keywords" ? (values.keywords ?? "").split(",") : [values[field]];
    for (const word of terms.flatMap((term) => [...new Set(wordsOf(term))])) {
      seen.set(word, [...(seen.get(word) ?? []), field]);
    }
  }
  return [...seen]
    .filter(([, found]) => found.length > 1)
    .map(([word, found]) => ({ locale, word, fields: found }));
}

/** A keyword field as its set of terms, so order, case and spaces around commas do not count. */
const termSet = (keywords: string | null | undefined): string =>
  [
    ...new Set(
      (keywords ?? "")
        .split(",")
        .map((term) => wordsOf(term).join(" "))
        .filter(Boolean),
    ),
  ]
    .toSorted()
    .join(",");

/** The locales that share a keyword field, two or more to a group; an empty field shares nothing. */
function identicalIn(keywords: [string, string | null | undefined][]): string[][] {
  const groups = new Map<string, string[]>();
  for (const [locale, field] of keywords) {
    const terms = termSet(field);
    if (terms !== "") {
      groups.set(terms, [...(groups.get(terms) ?? []), locale]);
    }
  }
  return [...groups.values()].filter((locales) => locales.length > 1);
}

/** The numbers of the Listing in `dir`, which holds one version directory. */
export function listingStats(dir: string): Stats {
  const versions = versionDirectories(dir);
  const [version] = versions;
  if (version === undefined || versions.length > 1) {
    throw new Error(`${versions.length} version directories, not one`);
  }
  const settings = loadSettings(dir);
  // The settings' locales in the settings' order, then any other by name.
  const rank = (locale: string): number => {
    const at = settings.locales.indexOf(locale);
    return at < 0 ? settings.locales.length : at;
  };
  const appInfo = localesIn(join(dir, "app-info"));
  const versioned = localesIn(join(dir, "version", version));
  const locales = [...new Set([...appInfo, ...versioned])].toSorted(
    (a, b) => rank(a) - rank(b) || a.localeCompare(b),
  );

  const findings: Finding[] = [];
  const read = locales.flatMap((locale): [string, AppInfo, VersionFields][] => {
    const info = parseFile({ dir, file: `app-info/${locale}.json` }, appInfoSchema, "format");
    const fields = parseFile(
      { dir, file: `version/${version}/${locale}.json` },
      versionSchema,
      "format",
    );
    if ("data" in info && "data" in fields) {
      return [[locale, info.data, fields.data]];
    }
    findings.push(
      ...("findings" in info ? info.findings : []),
      ...("findings" in fields ? fields.findings : []),
    );
    return [];
  });
  if (findings.length > 0) {
    throw new Error(
      `run bascripts store listing --check; a file cannot be read:\n${findings.map(formatFinding).join("\n")}`,
    );
  }

  const repeats: Repeat[] = [];
  const keywords: [string, string | null | undefined][] = [];
  const usage = read.map(([locale, info, fields]): Usage => {
    const values = { ...fields, name: info.name, subtitle: info.subtitle };
    const used = (field: Field): Used => ({
      used: measure(field, values[field]),
      limit: LIMITS[field],
    });
    const measured = {
      name: used("name"),
      subtitle: used("subtitle"),
      keywords: used("keywords"),
      promotionalText: used("promotionalText"),
      description: used("description"),
      whatsNew: used("whatsNew"),
    };
    repeats.push(...repeatsIn(locale, values));
    keywords.push([locale, fields.keywords]);
    return { locale, fields: measured };
  });
  return { version, usage, repeats, identical: identicalIn(keywords) };
}

const COLUMNS: [Field, string][] = [
  ["name", "name"],
  ["subtitle", "subtitle"],
  ["keywords", "keywords (bytes)"],
  ["promotionalText", "promotional text"],
  ["description", "description"],
  ["whatsNew", "what's new"],
];

const line = (cells: string[]): string => `| ${cells.join(" | ")} |`;

function table(head: string[], rows: string[][]): string[] {
  if (rows.length === 0) {
    return ["None."];
  }
  return [
    line(head),
    line(head.map((cell) => "-".repeat(cell.length))),
    ...rows.map((row) => line(row)),
  ];
}

/** The numbers as markdown: one section each for limits, repeats and identical fields. */
export function formatStats({ version, usage, repeats, identical }: Stats): string {
  return [
    `## Limits used — version ${version}`,
    "",
    ...table(
      ["locale", ...COLUMNS.map(([, title]) => title)],
      usage.map(({ locale, fields }) => [
        locale,
        ...COLUMNS.map(([field]) => `${fields[field].used}/${fields[field].limit}`),
      ]),
    ),
    "",
    "## Words repeated in name, subtitle and keywords",
    "",
    ...table(
      ["locale", "word", "fields"],
      repeats.map(({ locale, word, fields }) => [locale, `\`${word}\``, fields.join(", ")]),
    ),
    "",
    "## Keyword fields identical across locales",
    "",
    ...table(
      ["locales"],
      identical.map((locales) => [locales.join(", ")]),
    ),
    "",
  ].join("\n");
}
