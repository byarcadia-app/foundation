// The licence of every package the release app ships, in the iOS bundle or as autolinked native code,
// and of the works outside node_modules: the production dependencies also install build tools.

import { dirname, join } from "node:path";

import * as z from "zod/mini";

import { directDependencies, readManifest, type Manifest } from "./manifest.ts";
import type { Project, Work } from "./project.ts";
import { cleanText, copyrightHolder } from "./text.ts";
import { readRequired, type Tree } from "./tree.ts";

/** One entry of the list: a name and a licence text, with every version that shares them. */
export type Acknowledgement = {
  name: string;
  versions: string[];
  licence: string;
  holder: string | null;
  /** The index of its text in `texts`. */
  text: number;
  /** Whether the text is the standard one, not a file the package ships. */
  standard: boolean;
};
export const Acknowledgement: z.ZodMiniType<Acknowledgement> = z.object({
  name: z.string(),
  versions: z.array(z.string()),
  licence: z.string(),
  holder: z.nullable(z.string()),
  text: z.number(),
  standard: z.boolean(),
});

/** The written list: its entries, and each licence text once. */
export type Acknowledgements = { works: Acknowledgement[]; texts: string[] };
export const Acknowledgements: z.ZodMiniType<Acknowledgements> = z.object({
  works: z.array(Acknowledgement),
  texts: z.array(z.string()),
});

type Entry = Omit<Acknowledgement, "text" | "versions"> & {
  version: string | null;
  text: string;
};

const LICENCE_FILE = /^(licen[cs]e|copying|unlicense)([._-]|$)/i;
// Apache-2.0 section 4(d): a NOTICE file the package ships travels with its licence.
const NOTICE_FILE = /^notice([._-]|$)/i;

/** Every file of a package `pattern` names, joined: some ship one per licence of an `OR`. */
function filesOf(tree: Tree, dir: string, pattern: RegExp): string {
  return tree
    .files(dir)
    .filter((name) => pattern.test(name))
    .toSorted()
    .map((name) => cleanText(readRequired(tree, join(dir, name))))
    .join("\n\n");
}

/** The standard text of every licence of an `AND`, each applies, and of the first of an `OR`. */
function standardText(
  project: Project,
  { licence, holder, key }: { licence: string; holder: string | null; key: string },
): string {
  const { tree, standard } = project;
  const files = new Set(tree.files(standard));
  const terms = licence.replace(/[()]/g, "").split(/\s+AND\s+/);
  const ids = terms.map((term) => term.split(/\s+OR\s+/).find((id) => files.has(`${id}.txt`)));
  return ids
    .map((id) => {
      if (id === undefined) {
        throw new Error(
          `${key} ships no licence text, and ${standard} lacks a standard ${licence}`,
        );
      }
      const text = cleanText(readRequired(tree, join(standard, `${id}.txt`)));
      if (holder === null) {
        return text;
      }
      const [title, ...rest] = text.split("\n\n");
      return [title, `Copyright (c) ${holder}`, ...rest].join("\n\n");
    })
    .join("\n\n");
}

type Found = { dir: string; pkg: Manifest };

/** Each installed package the root's `dependencies` reach, through peers too, with its directory. */
function productionPackages({ tree, root }: Project): Found[] {
  const top = tree.realpath(root);
  if (top === null) {
    throw new Error(`${root} does not exist`);
  }
  const found = new Map<string, Found>();

  // The directory of `name` as Node resolves it from `from`, never above the root; null when absent.
  const resolvePackage = (from: string, name: string): string | null => {
    for (let dir = from; ; dir = dirname(dir)) {
      const path = tree.realpath(join(dir, "node_modules", name));
      if (path !== null) {
        return path;
      }
      if (dir === top || !dir.startsWith(`${top}/`)) {
        return null;
      }
    }
  };

  const visit = (dir: string): void => {
    const pkg = readManifest(tree, dir);
    if (found.has(pkg.key)) {
      return;
    }
    found.set(pkg.key, { dir, pkg });
    for (const name of pkg.dependencies) {
      const child = resolvePackage(dir, name);
      if (child === null) {
        if (pkg.optional.has(name)) {
          continue;
        }
        throw new Error(
          `${name}, a dependency of ${pkg.key}, is not installed: run \`pnpm install\``,
        );
      }
      if (!readManifest(tree, child).isPlatformBinary) {
        visit(child);
      }
    }
  };

  for (const name of directDependencies(tree, top)) {
    const dir = resolvePackage(top, name);
    if (dir === null) {
      throw new Error(`${name} is not installed: run \`pnpm install\``);
    }
    visit(dir);
  }
  // The peers go last: the order of the packages is the order of the texts in the written file, so a
  // peer the dependencies reach too keeps its place. The loop also takes the packages it adds. A peer
  // the app installs for development is no production dependency.
  const development = new Set(
    directDependencies(tree, top, "devDependencies").map((name) => resolvePackage(top, name)),
  );
  for (const { dir, pkg } of found.values()) {
    for (const name of pkg.peers) {
      const peer = resolvePackage(dir, name);
      if (peer !== null && !development.has(peer) && !readManifest(tree, peer).isPlatformBinary) {
        visit(peer);
      }
    }
  }
  return [...found.values()];
}

function packageEntry(project: Project, { dir, pkg }: Found): Entry {
  const { tree, licenceOf } = project;
  const { name, version, author, key } = pkg;
  const licence = pkg.licence ?? licenceOf.get(name) ?? null;
  if (licence === null) {
    throw new Error(
      `${key} names no licence in its package.json: add it to the licences of the app`,
    );
  }
  const notice = filesOf(tree, dir, NOTICE_FILE);
  const withNotice = (text: string): string => (notice === "" ? text : `${text}\n\n${notice}`);
  const own = filesOf(tree, dir, LICENCE_FILE);
  // Apache-2.0 section 4(a) asks for the licence itself, not only the header that points to it.
  if (own !== "" && licence.includes("Apache-2.0") && !own.includes("TERMS AND CONDITIONS")) {
    const holder = copyrightHolder(own) ?? author;
    const text = withNotice(
      `${own}\n\n${standardText(project, { licence: "Apache-2.0", holder: null, key })}`,
    );
    return { name, version, licence, holder, text, standard: false };
  }
  if (own !== "") {
    const holder = copyrightHolder(own) ?? author;
    return { name, version, licence, holder, text: withNotice(own), standard: false };
  }
  const text = withNotice(standardText(project, { licence, holder: author, key }));
  return { name, version, licence, holder: author, text, standard: true };
}

function workEntry({ tree, root }: Project, work: Work): Entry {
  const text = work.files
    .map((file) => cleanText(readRequired(tree, join(root, file))))
    .join("\n\n");
  const holder = work.holder ?? copyrightHolder(text);
  return { name: work.name, version: null, licence: work.licence, holder, text, standard: false };
}

const byName = (a: Acknowledgement, b: Acknowledgement): number => {
  const left = a.name.toLowerCase();
  const right = b.name.toLowerCase();
  return left < right ? -1 : left > right ? 1 : 0;
};

/** The `name@version` of each package a written list holds, to collect the same list again. */
export function shippedIn(acknowledgements: Acknowledgements): Set<string> {
  return new Set(
    acknowledgements.works.flatMap((entry) =>
      entry.versions.map((version) => `${entry.name}@${version}`),
    ),
  );
}

/**
 * One entry per name and licence text, with its versions, and the works of the project; with
 * `shipped`, only the packages it names.
 */
export function collectAcknowledgements(
  project: Project,
  shipped?: ReadonlySet<string>,
): Acknowledgements {
  const installed = productionPackages(project);
  const keys = new Set(installed.map(({ pkg }) => pkg.key));
  for (const key of shipped ?? []) {
    if (!keys.has(key)) {
      throw new Error(
        `${key} ships, but no production dependency installs it: run \`bascripts licences\``,
      );
    }
  }
  const packages =
    shipped === undefined ? installed : installed.filter(({ pkg }) => shipped.has(pkg.key));
  const entries = [
    ...packages.map((found) => packageEntry(project, found)),
    ...project.works.map((work) => workEntry(project, work)),
  ];
  const texts: string[] = [];
  const textIndex = new Map<string, number>();
  const merged = new Map<string, Acknowledgement>();

  for (const entry of entries) {
    let text = textIndex.get(entry.text);
    if (text === undefined) {
      text = texts.length;
      textIndex.set(entry.text, text);
      texts.push(entry.text);
    }
    const key = `${entry.name}\n${entry.licence}\n${text}`;
    const same = merged.get(key);
    if (same === undefined) {
      const versions = entry.version === null ? [] : [entry.version];
      const { name, licence, holder, standard } = entry;
      merged.set(key, { name, versions, licence, holder, text, standard });
    } else if (entry.version !== null) {
      same.versions.push(entry.version);
    }
  }

  const works = [...merged.values()];
  for (const entry of works) {
    entry.versions.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  }
  return { works: works.toSorted((a, b) => byName(a, b) || a.text - b.text), texts };
}

/** The direct dependencies a list leaves out that the project does not name unshipped. */
export function unlistedDependencies(
  { tree, root, unshipped }: Project,
  acknowledgements: Acknowledgements,
): string[] {
  const listed = new Set(acknowledgements.works.map((entry) => entry.name));
  return directDependencies(tree, root).filter((name) => !listed.has(name) && !unshipped.has(name));
}
