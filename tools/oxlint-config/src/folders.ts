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

const shared = "src/shared/";

export type Folders = {
  /** The root of the app, which holds `src/`. */
  readonly root: string;
  /**
   * The folders an app has yet to split, each with its trailing `/` and the number of files beside
   * each other in it, tests aside. For `src/shared/` they are the files outside a topic folder. The
   * number only goes down.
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

const tooHighProblems = (folder: string, count: number, listed: number): string[] =>
  count < listed
    ? [`crowded lists ${folder} with ${listed} files, and it holds ${count}: lower the number.`]
    : [];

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

  return tooHighProblems(folder, count, listed);
};

const looseProblems = (files: readonly string[], listed: number | undefined): string[] => {
  if (listed === undefined) {
    return files.map((name) => `${shared}${name} lies outside a topic folder: move it into one.`);
  }

  if (files.length === 0) {
    return [`Take ${shared} off crowded: no file lies outside a topic folder.`];
  }

  return files.length > listed
    ? [
        `${shared} holds ${files.length} files outside a topic folder, more than ${listed}: move each new one into a topic folder.`,
      ]
    : tooHighProblems(shared, files.length, listed);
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
    // A `shared/` that is gone gets only the line below.
    ...(existsSync(join(root, shared))
      ? looseProblems(read(root, shared).files, crowded[shared])
      : []),
    ...inTopics(shared),
    ...Object.keys(crowded)
      .filter((folder) => !existsSync(join(root, folder)))
      .map((folder) => `Take ${folder} off crowded: it is gone.`),
  ];
};
