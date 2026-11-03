import { createHash } from "node:crypto";

import * as z from "zod/mini";

/** A source of Expo's fingerprint: the JSON it hashed, or a file or directory by its hash. */
export type Source = { id: string; contents: string } | { path: string; hash: string | null };

/** The fingerprint as `native-fingerprint.json` records it: one hash per entry, and one of them all. */
export type Summary = {
  hash: string;
  sources: Record<string, string>;
};

// pnpm's store path carries a hash of the peers, which moves with `@babel/core`; one package at one
// version must hash the same wherever the store put it.
const STORE_PATH = /node_modules\/\.pnpm\/[^/]+\/node_modules\//g;
const normalize = (text: string): string => text.replace(STORE_PATH, "node_modules/");

const sha1 = (text: string): string => createHash("sha1").update(text).digest("hex");

const expoAutolinkingSchema = z.looseObject({
  modules: z.array(z.looseObject({ packageName: z.string() })),
});

// Expo SDK 57 keys React Native's autolinking by package; SDK 58 lists each package with its name.
const rnAutolinkingSchema = z.union([
  z.array(z.looseObject({ name: z.string() })),
  z.record(z.string(), z.unknown()),
]);

const appConfigSchema = z.record(z.string(), z.unknown());

/** The autolinking configs by package and the app config by key, so a change names what moved. */
function splitByPackageOrKey(id: string, text: string): [string, unknown][] | undefined {
  if (id.startsWith("expoAutolinkingConfig:")) {
    const parsed = expoAutolinkingSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      return undefined;
    }
    const { modules, ...rest } = parsed.data;
    return [
      [id, rest],
      ...modules.map((module): [string, unknown] => [`expo module ${module.packageName}`, module]),
    ];
  }
  if (id.startsWith("rncoreAutolinkingConfig:")) {
    const parsed = rnAutolinkingSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      return undefined;
    }
    const packages = Array.isArray(parsed.data)
      ? parsed.data.map((entry): [string, unknown] => [entry.name, entry])
      : Object.entries(parsed.data);
    return packages.map(([name, entry]): [string, unknown] => [`rn module ${name}`, entry]);
  }
  if (id === "expoConfig") {
    const parsed = appConfigSchema.safeParse(JSON.parse(text));
    return parsed.success
      ? Object.entries(parsed.data).map(([key, value]): [string, unknown] => [
          `app config ${key}`,
          value,
        ])
      : undefined;
  }
  return undefined;
}

/** Each entry of a source and the text that hashes it; any other source is one entry. */
function entriesOf(id: string, contents: string): [string, string][] {
  const text = normalize(contents);
  return (
    splitByPackageOrKey(id, text)?.map(([key, value]) => [key, JSON.stringify(value)]) ?? [
      [id, text],
    ]
  );
}

const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** One hash for the sources of an entry, such as a package each platform links, in any order. */
const combine = (hashes: string[]): string =>
  hashes.length === 1 ? hashes.join("") : sha1(hashes.toSorted(byCodeUnit).join());

export function summarize(sources: readonly Source[]): Summary {
  const hashes = new Map<string, string[]>();
  const add = (key: string, hash: string): void => {
    hashes.set(key, [...(hashes.get(key) ?? []), hash]);
  };
  for (const source of sources) {
    if ("contents" in source) {
      for (const [key, text] of entriesOf(source.id, source.contents)) {
        add(key, sha1(text));
      }
    } else if (source.hash !== null) {
      add(normalize(source.path), source.hash);
    }
  }
  const sorted = [...hashes]
    .map(([key, all]): [string, string] => [key, combine(all)])
    .toSorted(([a], [b]) => byCodeUnit(a, b));
  return {
    hash: sha1(sorted.map(([key, hash]) => `${key} ${hash}\n`).join("")),
    sources: Object.fromEntries(sorted),
  };
}

/** One line per entry added, removed or changed from `before` to `after`. */
export function changes(before: Record<string, string>, after: Record<string, string>): string[] {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].toSorted(byCodeUnit);
  return keys.flatMap((key) => {
    if (!(key in before)) {
      return [`  added    ${key}`];
    }
    if (!(key in after)) {
      return [`  removed  ${key}`];
    }
    return before[key] === after[key] ? [] : [`  changed  ${key}`];
  });
}
