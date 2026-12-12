import type { Tree } from "./tree.ts";

/** A work outside `node_modules` that the app ships: its licence texts are files of the project. */
export type Work = {
  name: string;
  licence: string;
  /** The holder to list; without it, the first copyright line of the texts. */
  holder?: string;
  /** The paths of its texts, from the project root. */
  files: readonly string[];
};

/** The project the collector reads: where its files are and what the app says about them. */
export type Project = {
  root: string;
  tree: Tree;
  /** The directory of the standard licence texts, `<id>.txt` each. */
  standard: string;
  works: readonly Work[];
  /** The licence of a package whose package.json names none, read from the LICENSE it ships. */
  licenceOf: ReadonlyMap<string, string>;
  /** The direct dependencies that may not reach the release app, each with the reason. */
  unshipped: ReadonlyMap<string, string>;
};

/** The works, licences and unshipped dependencies of Daylight Arc, the app the collector comes from. */
export const DAYLIGHT_ARC: Pick<Project, "licenceOf" | "unshipped" | "works"> = {
  // The city data, the number font and the country names: each ships as a file, not a package.
  works: [
    {
      name: "GeoNames",
      licence: "CC-BY-4.0",
      holder: "GeoNames",
      files: [
        "assets/acknowledgements/geonames.txt",
        "assets/acknowledgements/standard/CC-BY-4.0.txt",
      ],
    },
    { name: "Space Grotesk", licence: "OFL-1.1", files: ["assets/fonts/OFL.txt"] },
    {
      name: "Unicode CLDR",
      licence: "Unicode-3.0",
      files: ["assets/acknowledgements/unicode-cldr.txt"],
    },
  ],
  licenceOf: new Map([["suncalc", "BSD-2-Clause"]]),
  unshipped: new Map([
    ["react-dom", "the web renderer; the app builds for iOS only"],
    ["tailwindcss", "Uniwind compiles the classes into styles at build time"],
  ]),
};
