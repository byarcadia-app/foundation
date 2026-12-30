// The relative imports of a file of `src/`. Rust's regex has no lookahead, so a pattern counts the
// leading `../` by how deep the file lies.
import type { Pattern } from "./bans.ts";

/**
 * Where a file of an entered Layer lies: at the root of its folder, as `src/modules/maps/x.ts`, in a
 * topic folder, as `src/modules/maps/tile/x.ts`, or below one.
 */
export type Depth = "root" | "topic" | "below";

/** The files of a folder of `src/` at one `Depth`. */
export type FileSet = { readonly files: string; readonly depth: Depth };

const depths: readonly Depth[] = ["root", "topic", "below"];

const up = "\\.\\./(\\./)*";

// A `..` after a named or an empty segment, as in `./sub/../../x` or `.//../x`: it would climb past
// a count of the leading `../`.
const climbsBack = "^\\.\\.?/(.*/)?(/|([^/]*[^/.][^/]*|\\.{3,})/(.*/)?\\.\\.(/|$))";

/** The `Depth` of a path in an entered Layer: a file, or a folder with its trailing `/`. */
export const depthOf = (path: string): Depth => {
  const folders = path.split("/").length - 1;

  return depths[Math.min(Math.max(folders - 3, 0), 2)] ?? "root";
};

/**
 * The file sets of a folder, one for each `Depth` inside it. A later one matches files of the ones
 * before it, so its override goes after theirs.
 */
export const fileSets = (folder: string): FileSet[] => {
  const own = folder.split("/").length - 1;

  return [
    { files: `${folder}**`, depth: depthOf(folder) },
    ...depths
      .map((depth, index) => ({ depth, steps: index + 3 - own }))
      .filter(({ depth, steps }) => depth !== "root" && steps > 0)
      .map(({ depth, steps }) => ({ files: `${folder}${"*/".repeat(steps)}**/*`, depth })),
  ];
};

// From the root of a folder, `../x` and `../../x` stay in `src/`, and `../../../x`, such as an asset,
// leaves it. From a topic folder, `../x` stays in the folder, and `../../../../x` leaves `src/`.
const entered: Readonly<
  Record<Depth, (folder: string) => { readonly regex: string; readonly message: string }>
> = {
  root: (folder) => ({
    regex: `^(\\./)*${up}(${up})?[^./]`,
    message: `A relative import stays inside its folder of ${folder}: reach another folder through @/`,
  }),
  topic: (folder) => ({
    regex: `^(\\./)*${up}${up}(${up})?[^./]`,
    message: `A relative import stays inside its folder of ${folder}: reach another folder through @/`,
  }),
  below: (folder) => ({
    regex: `^(\\./)*${up}`,
    message: `A folder of ${folder} holds topic folders one level deep: move the file up into its topic`,
  }),
};

/** What a relative import of a file in an entered Layer may not reach. */
export const enteredPattern = (layer: string, depth: Depth, docs: string): Pattern => {
  const { regex, message } = entered[depth](`src/${layer}/`);

  return { regex, message: `${message} (${docs}).` };
};

/** What no file of `src/` writes, whatever its Layer. */
export const plainFormPatterns = (docs: string): Pattern[] => [
  {
    regex: climbsBack,
    message: `Write a relative import in its plain form, such as ../x, never through a folder it climbs back out of (${docs}).`,
  },
  {
    regex: "^\\.\\.?/(.*/)?src(/|$)",
    message: `Import from src/ through @/, never by a relative path (${docs}).`,
  },
];

const anyClimb = "\\.\\.(/|$)|\\.\\.?/(.*/)?\\.\\.(/|$)";

/** The paths that leave a Package candidate: `@/`, and a relative one that climbs out of its folder. */
export const leavesCandidate: Readonly<Record<Depth, string>> = {
  root: `^(@/|${anyClimb})`,
  // One `../` reaches the candidate's root or another topic; `..` alone is its own `index.ts`.
  topic: `^(@/|(\\./)*\\.\\./?$|(\\./)*${up}(.*/)?\\.\\.(/|$)|\\./(.*/)?[^/.][^/]*/(.*/)?\\.\\.(/|$))`,
  below: `^(@/|${anyClimb})`,
};
