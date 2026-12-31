// The folders inside a Module, a folder of `infra/` and `shared/` (foundation ADR 0012). oxlint reads
// one file at a time and never sees a folder, so an app runs this as a test.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const kinds: ReadonlySet<string> = new Set([
  "components",
  "constants",
  "helpers",
  "hooks",
  "lib",
  "screens",
  "types",
  "utils",
]);

const mostFiles = 15;

export type Folders = {
  /** The root of the app, which holds `src/`. */
  readonly root: string;
  /**
   * The folders an app has yet to split, each with its trailing `/` and the number of files beside
   * each other in it, tests aside. The number only goes down.
   */
  readonly crowded?: Readonly<Record<string, number>>;
};

type Content = { readonly folders: readonly string[]; readonly files: readonly string[] };

const read = (root: string, folder: string): Content => {
  if (!existsSync(join(root, folder))) {
    return { folders: [], files: [] };
  }

  const entries = readdirSync(join(root, folder), { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  return {
    folders: entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
    files: entries
      .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
      .map((entry) => entry.name)
      .filter((name) => !/\.test\.tsx?$/.test(name)),
  };
};

const crowdProblems = (folder: string, count: number, listed: number | undefined): string[] => {
  if (count <= mostFiles) {
    return listed === undefined
      ? []
      : [`Take ${folder} off crowded: it holds ${count} files, and ${mostFiles} may.`];
  }

  if (listed === undefined || count > listed) {
    return [
      `${folder} holds ${count} files beside each other, more than ${listed ?? mostFiles}: give each use case a folder of its own.`,
    ];
  }

  return count < listed
    ? [`crowded lists ${folder} with ${listed} files, and it holds ${count}: lower the number.`]
    : [];
};

/**
 * What breaks the layout of ADR 0012 inside the folders of `src/modules/`, `src/infra/` and
 * `src/shared/`, one line each. An app's test expects none.
 */
export const folderProblems = ({ root, crowded = {} }: Folders): string[] => {
  const inTopic = (topic: string): string[] => {
    const { folders, files } = read(root, topic);

    return [
      ...folders.map(
        (name) => `${topic}${name}/ lies inside a topic folder: folders go one level deep.`,
      ),
      ...(files.includes("index.ts")
        ? [`${topic}index.ts: a topic folder has no entry of its own, import its files.`]
        : []),
      ...crowdProblems(topic, files.length, crowded[topic]),
    ];
  };

  const inTopics = (parent: string): string[] =>
    read(root, parent).folders.flatMap((name) => [
      ...(kinds.has(name)
        ? [`${parent}${name}/ is named for a kind of file: name it for its topic.`]
        : []),
      ...inTopic(`${parent}${name}/`),
    ]);

  const entered = ["src/modules/", "src/infra/"].flatMap((layer) =>
    read(root, layer).folders.map((name) => `${layer}${name}/`),
  );

  return [
    ...entered.flatMap((folder) => [
      ...crowdProblems(folder, read(root, folder).files.length, crowded[folder]),
      ...inTopics(folder),
    ]),
    ...read(root, "src/shared/").files.map(
      (name) => `src/shared/${name} lies outside a topic folder: move it into one.`,
    ),
    ...inTopics("src/shared/"),
    ...Object.keys(crowded)
      .filter((folder) => !existsSync(join(root, folder)))
      .map((folder) => `Take ${folder} off crowded: it is gone.`),
  ];
};
