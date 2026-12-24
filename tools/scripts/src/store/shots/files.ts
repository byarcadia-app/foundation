// The Store shots under `store/shots/` against App Store Connect's rules, offline.
// Each Listing locale holds the same files: one to ten 6.9" `<NN>-<slug>.png`, optionally `duo/` and
// `universal.png`, each a PNG at its size (the Tool's README, `bascripts store shots`).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import {
  DUO_DIR,
  DUO_SIZES,
  pngProblems,
  pngSize,
  sameOrientation,
  SHOT_SIZE,
  type Size,
  UNIVERSAL,
  UNIVERSAL_SIZE,
} from "./rules.ts";

export const SHOTS = "store/shots";
/** App Store Connect shows at most ten screenshots in one set. */
export const MAX_SHOTS = 10;

const NAME = /^\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.png$/u;

export type ShotRule = "folder" | "locales" | "name" | "count" | "png" | "orientation";
export type ShotFinding = { path: string; rule: ShotRule; detail: string };

export const formatShotFinding = ({ path, rule, detail }: ShotFinding): string =>
  `${path} — ${rule}: ${detail}`;

const isDir = (path: string): boolean => existsSync(path) && statSync(path).isDirectory();
const isFile = (path: string): boolean => existsSync(path) && statSync(path).isFile();

/** The visible entries of `dir` in byte order; null when it is no directory. A hidden file is no Store shot. */
function entriesIn(dir: string): string[] | null {
  if (!isDir(dir)) {
    return null;
  }
  return readdirSync(dir)
    .filter((name) => !name.startsWith("."))
    .toSorted();
}

/** The Store shots of one set in `dir`, in the order the product page shows them: its PNGs named `NN-slug`. */
export function shotNamesIn(dir: string): string[] {
  return (entriesIn(dir) ?? []).filter((name) => NAME.test(name) && isFile(join(dir, name)));
}

/**
 * A set of one to ten `NN-slug` PNGs in `dir`: its findings, the paths below the locale it holds, and
 * its size. A set taking several sizes, the Duo ones, is in the orientation of its first shot; a shot
 * in another one is a finding of its own.
 */
function checkSet({
  dir,
  path,
  entries,
  size,
}: {
  dir: string;
  path: (name: string) => string;
  entries: string[];
  size: Size | readonly Size[];
}): { findings: ShotFinding[]; held: string[]; size: Size } {
  const findings: ShotFinding[] = [];
  const held: string[] = [];
  const shots = entries.filter((name) => NAME.test(name) && isFile(join(dir, name)));
  const sizes: readonly Size[] = "width" in size ? [size] : size;
  const first = shots[0] === undefined ? null : pngSize(readFileSync(join(dir, shots[0])));
  const set =
    first === null
      ? (sizes[0] ?? SHOT_SIZE)
      : (sizes.find((it) => sameOrientation(it, first)) ?? sizes[0] ?? SHOT_SIZE);
  if (shots.length === 0 || shots.length > MAX_SHOTS) {
    findings.push({
      path: path("").replace(/\/$/u, ""),
      rule: "count",
      detail: `${shots.length} Store shot(s), not 1 to ${MAX_SHOTS}`,
    });
  }
  for (const name of shots) {
    held.push(path(name));
    const bytes = readFileSync(join(dir, name));
    const own = pngSize(bytes);
    const other = sizes.find((it) => own?.width === it.width && own.height === it.height);
    if (other !== undefined && other !== set) {
      findings.push({
        path: path(name),
        rule: "orientation",
        detail: `${other.width} × ${other.height}, but ${path(shots[0] ?? "")} is ${set.width} × ${set.height}: one folder holds one orientation`,
      });
      continue;
    }
    for (const detail of pngProblems(bytes, set)) {
      findings.push({ path: path(name), rule: "png", detail });
    }
  }
  return { findings, held, size: set };
}

/** One locale's folder: its findings, and the paths below it that the other locales must hold too. */
function checkLocale(
  shots: string,
  locale: string,
): { findings: ShotFinding[]; held: string[]; duo: Size | null } {
  const dir = join(shots, locale);
  const entries = entriesIn(dir) ?? [];
  const extra = entries.filter((name) => name === DUO_DIR || name === UNIVERSAL);
  const findings: ShotFinding[] = [];
  for (const name of entries) {
    const known = NAME.test(name) || name === DUO_DIR || name === UNIVERSAL;
    const right = name === DUO_DIR ? isDir(join(dir, name)) : isFile(join(dir, name));
    if (!known || !right) {
      findings.push({
        path: `${locale}/${name}`,
        rule: "name",
        detail: `not <NN>-<slug>.png (two digits, a lowercase slug), ${DUO_DIR}/ or ${UNIVERSAL}`,
      });
    }
  }
  const phone = checkSet({
    dir,
    path: (name) => `${locale}/${name}`,
    entries,
    size: SHOT_SIZE,
  });
  const held = [...phone.held];
  let duoSize: Size | null = null;
  findings.push(...phone.findings);
  if (extra.includes(DUO_DIR) && isDir(join(dir, DUO_DIR))) {
    const duoDir = join(dir, DUO_DIR);
    const duoEntries = entriesIn(duoDir) ?? [];
    for (const name of duoEntries.filter((it) => !NAME.test(it) || !isFile(join(duoDir, it)))) {
      findings.push({
        path: `${locale}/${DUO_DIR}/${name}`,
        rule: "name",
        detail: "not <NN>-<slug>.png: two digits, a lowercase slug",
      });
    }
    const duo = checkSet({
      dir: duoDir,
      path: (name) => `${locale}/${DUO_DIR}/${name}`,
      entries: duoEntries,
      size: DUO_SIZES,
    });
    duoSize = duo.held.length > 0 ? duo.size : null;
    held.push(...duo.held);
    findings.push(...duo.findings);
  }
  if (extra.includes(UNIVERSAL) && isFile(join(dir, UNIVERSAL))) {
    held.push(`${locale}/${UNIVERSAL}`);
    for (const detail of pngProblems(readFileSync(join(dir, UNIVERSAL)), UNIVERSAL_SIZE)) {
      findings.push({ path: `${locale}/${UNIVERSAL}`, rule: "png", detail });
    }
  }
  return { findings, held: held.map((path) => path.slice(locale.length + 1)), duo: duoSize };
}

/** Every finding the Store shots under `shots` hold against the rules for the Listing's `locales`. */
export function checkShots(shots: string, locales: readonly string[]): ShotFinding[] {
  const root = entriesIn(shots);
  if (root === null) {
    return [{ path: SHOTS, rule: "folder", detail: "missing" }];
  }
  const findings: ShotFinding[] = [];
  for (const entry of root) {
    if (!locales.includes(entry)) {
      findings.push({ path: entry, rule: "locales", detail: "not a Listing locale's folder" });
    }
  }
  const held = new Map<string, string[]>();
  const duos = new Map<string, Size>();
  for (const locale of locales) {
    if (!isDir(join(shots, locale))) {
      findings.push({ path: locale, rule: "locales", detail: "a Listing locale with no folder" });
      continue;
    }
    const checked = checkLocale(shots, locale);
    findings.push(...checked.findings);
    held.set(locale, checked.held);
    if (checked.duo !== null) {
      duos.set(locale, checked.duo);
    }
  }
  const [duoLocale, duoReference] = [...duos][0] ?? [];
  for (const [locale, size] of duos) {
    if (duoReference !== undefined && !sameOrientation(size, duoReference)) {
      findings.push({
        path: `${locale}/${DUO_DIR}`,
        rule: "orientation",
        detail: `${size.width} × ${size.height}, but ${duoLocale}/${DUO_DIR} is ${duoReference.width} × ${duoReference.height}: every locale holds one orientation`,
      });
    }
  }
  // Every locale holds the Store shots of the first locale that has any.
  const [reference, expected] = [...held].find(([, names]) => names.length > 0) ?? [];
  for (const [locale, names] of held) {
    if (expected !== undefined && names.join(", ") !== expected.join(", ")) {
      findings.push({
        path: locale,
        rule: "locales",
        detail: `${names.join(", ") || "no Store shot"}, not ${reference}'s ${expected.join(", ")}`,
      });
    }
  }
  return findings;
}
