import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";

import {
  Acknowledgements,
  collectAcknowledgements,
  shippedIn,
  unlistedDependencies,
} from "./collect.ts";
import { PROJECT_FILE, readProjectFile, type Project } from "./project.ts";
import { bundledPackages, exportedSources, nativePackages, runFrom } from "./shipped.ts";
import { DISK, type Tree } from "./tree.ts";

export type LicencesOptions = {
  /** Fail when the written file differs from what the command collects, and write nothing. */
  check: boolean;
  /** The list, from the root of the app. */
  file: string;
  /** The directory of the standard licence texts, from the root of the app. */
  standard: string;
};

export const DEFAULT_FILE = "assets/acknowledgements/licences.json";
export const DEFAULT_STANDARD = "assets/acknowledgements/standard";

/** The options of `bascripts licences`, or `undefined` for an argument it does not take. */
export function parseLicences(args: string[]): LicencesOptions | undefined {
  try {
    const { values } = parseArgs({
      args,
      options: {
        check: { type: "boolean" },
        file: { type: "string" },
        standard: { type: "string" },
      },
      allowPositionals: false,
      strict: true,
    });
    return {
      check: values.check === true,
      file: values.file ?? DEFAULT_FILE,
      standard: values.standard ?? DEFAULT_STANDARD,
    };
  } catch {
    return undefined;
  }
}

/** What the release app ships, read from the bundle and from autolinking. */
export type Shipping = {
  /** The files of the production iOS bundle, from its source maps. */
  sources: () => string[];
  /** The `name@version` of each package whose native code the app builds. */
  native: () => Set<string>;
};

export type Environment = {
  tree: Tree;
  shipping: Shipping;
};

/** The disk, and `expo` and `expo-modules-autolinking` of the app at `root`. */
export function liveEnvironment(root: string): Environment {
  const run = runFrom(root);
  return {
    tree: DISK,
    shipping: { sources: () => exportedSources(run), native: () => nativePackages(run, DISK) },
  };
}

/** The file the list is written as, from the packages `bundled` and the native code. */
function render(project: Project, shipping: Shipping, bundled: ReadonlySet<string>): string {
  const list = collectAcknowledgements(project, new Set([...bundled, ...shipping.native()]));
  const unlisted = unlistedDependencies(project, list);
  if (unlisted.length > 0) {
    throw new Error(
      `${unlisted.join(", ")} neither ship nor stand in the unshipped dependencies of the app`,
    );
  }
  return `${JSON.stringify(list, null, 1)}\n`;
}

/** The list a file holds, or `null` when the file is no list. */
function readList(text: string): Acknowledgements | null {
  try {
    return Acknowledgements.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

/**
 * `bascripts licences`: writes the licence of every package the release app ships, and of its works
 * outside `node_modules`, to `options.file`, with the app's data from the `project.json` beside it.
 * With `check` it writes nothing and returns 1 when the written file is stale.
 */
export function licences(root: string, options: LicencesOptions, env: Environment): number {
  const file = resolve(root, options.file);
  const shown = relative(root, file) || file;
  const projectFile = join(dirname(file), PROJECT_FILE);
  const project: Project = {
    ...readProjectFile(env.tree, projectFile, relative(root, projectFile)),
    tree: env.tree,
    root,
    standard: resolve(root, options.standard),
  };
  const written = project.tree.read(file);

  if (options.check) {
    if (written === null) {
      console.error(`licences: ${shown} is missing: run \`bascripts licences\``);
      return 1;
    }
    const listed = readList(written);
    if (listed === null || render(project, env.shipping, shippedIn(listed)) !== written) {
      console.error(`licences: ${shown} is stale: run \`bascripts licences\` and commit it`);
      return 1;
    }
    console.log(`licences: ${shown} is up to date`);
    return 0;
  }

  const bundled = bundledPackages(env.shipping.sources(), project);
  const json = render(project, env.shipping, bundled);
  project.tree.write(file, json);
  const { works, texts } = Acknowledgements.parse(JSON.parse(json));
  console.log(
    `licences: ${works.length} entries, ${texts.length} licence texts written to ${shown}`,
  );
  return 0;
}
