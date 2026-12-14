import type { FeaturedWork } from "./create-acknowledgements.ts";
import type { Acknowledgement } from "./schema.ts";

/** A work of the list with its index in `works`, which the licence screen opens. */
export type ListedWork = {
  /** The name a person knows the work by. */
  label: string;
  work: Acknowledgement;
  index: number;
};

/** The release and, after the first hyphen, the pre-release of a version, without build metadata. */
function partsOf(version: string): [string, string | undefined] {
  const plain = version.split("+")[0] ?? version;
  const hyphen = plain.indexOf("-");
  return hyphen === -1 ? [plain, undefined] : [plain.slice(0, hyphen), plain.slice(hyphen + 1)];
}

/** Above zero when `a` is the later version; a pre-release ranks below its release. */
function compareVersions(a: string, b: string): number {
  const [coreA, preA] = partsOf(a);
  const [coreB, preB] = partsOf(b);
  const core = coreA.localeCompare(coreB, "en", { numeric: true });
  if (core !== 0 || preA === preB) {
    return core;
  }
  if (preA === undefined || preB === undefined) {
    return preA === undefined ? 1 : -1;
  }
  return preA.localeCompare(preB, "en", { numeric: true });
}

const newestOf = (work: Acknowledgement): string =>
  [...work.versions].sort((a, b) => compareVersions(b, a))[0] ?? "";

/** The name a person knows a work by: its featured label, or else its name. */
export function labelOf(featured: readonly FeaturedWork[], name: string): string {
  return featured.find((work) => work.name === name)?.label ?? name;
}

/**
 * The featured works in the app's order; one the list lacks is left out. A name with more than one
 * entry, one per licence text, shows the entry of its newest version.
 */
export function featuredOf(
  featured: readonly FeaturedWork[],
  works: readonly Acknowledgement[],
): ListedWork[] {
  return featured.flatMap(({ name, label = name }) => {
    const newest = works
      .map((work, index) => ({ work, index }))
      .filter(({ work }) => work.name === name)
      .sort((a, b) => compareVersions(newestOf(b.work), newestOf(a.work)))[0];
    return newest === undefined ? [] : [{ label, ...newest }];
  });
}

/** The names with more than one entry, one per licence text: their rows show the versions. */
export function repeatedNames(works: readonly Acknowledgement[]): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const { name } of works) {
    (seen.has(name) ? repeated : seen).add(name);
  }
  return repeated;
}

// A line that stands on its own: a copyright notice or an item of a list of conditions.
const OWN_LINE =
  /^(Copyright (\([cC]\)|©|\d|\[|\{)|All rights reserved|\([a-z]\) |©|[*•-] |\d+\. )/;

/**
 * A licence text as paragraphs that wrap to the screen: the line breaks of a text hard-wrapped at 80
 * columns become spaces, a blank line parts two paragraphs, and a notice or a list item keeps its line.
 */
export function paragraphsOf(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => {
      let joined = "";
      for (const line of paragraph.split("\n").map((part) => part.trim())) {
        if (line !== "") {
          const gap = OWN_LINE.test(line) ? "\n" : " ";
          joined = joined === "" ? line : `${joined}${gap}${line}`;
        }
      }
      return joined;
    })
    .filter((paragraph) => paragraph !== "");
}
