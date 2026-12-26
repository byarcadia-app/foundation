import * as z from "zod/mini";

import type { Tree } from "./tree.ts";

/**
 * A work outside `node_modules` that the app ships: its licence texts are files of the project.
 * `holder` is the holder to list; without it, the first copyright line of the texts. `files` are
 * the paths of its texts, from the project root.
 */
export type Work = {
  name: string;
  licence: string;
  holder?: string | undefined;
  files: string[];
};

const Work: z.ZodMiniType<Work> = z.object({
  name: z.string().check(z.minLength(1)),
  licence: z.string().check(z.minLength(1)),
  holder: z.optional(z.string()),
  files: z.array(z.string().check(z.minLength(1))).check(z.minLength(1)),
});

const StringMap = z.record(z.string(), z.string());

/** What an app keeps in its project file; each field is empty when the app leaves it out. */
const ProjectFile = z.pipe(
  z.strictObject({
    works: z.optional(z.array(Work)),
    licenceOf: z.optional(StringMap),
    unshipped: z.optional(StringMap),
  }),
  z.transform((file) => ({
    works: file.works ?? [],
    licenceOf: new Map(Object.entries(file.licenceOf ?? {})),
    unshipped: new Map(Object.entries(file.unshipped ?? {})),
  })),
);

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

/** The name of the project file, kept beside the licence list. */
export const PROJECT_FILE = "project.json";

/**
 * What the app says about its own files, read from the file at `path`. Without the file each field
 * is empty; a file that is no JSON, or has a wrong field, fails with its `shown` path and the field.
 */
export function readProjectFile(
  tree: Tree,
  path: string,
  shown: string,
): Pick<Project, "licenceOf" | "unshipped" | "works"> {
  const text = tree.read(path);
  if (text === null) {
    return ProjectFile.parse({});
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`${shown} is not JSON`);
  }
  const parsed = z.safeParse(ProjectFile, json);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    const field = issue?.path.map(String).join(".") || "the file";
    throw new Error(`${shown}: ${field}: ${issue?.message ?? "is invalid"}`);
  }
  return parsed.data;
}
