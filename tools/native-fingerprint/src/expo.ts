import { createRequire } from "node:module";
import { join } from "node:path";

import * as z from "zod/mini";

import type { Source } from "#src/summary.ts";

type Platform = "ios" | "android";

const platformSchema = z.enum(["ios", "android"]);

const sourceSchema = z.union([
  z.object({
    type: z.literal("contents"),
    id: z.string(),
    contents: z.union([z.string(), z.instanceof(Buffer)]),
  }),
  z.object({ filePath: z.string(), hash: z.nullable(z.string()) }),
]);

// Each schema names only what the Tool reads; zod wraps a function so its result is parsed too.
const fingerprintSchema = z.object({
  DEFAULT_SOURCE_SKIPS: z.number(),
  SourceSkips: z.object({
    ExpoConfigVersions: z.number(),
    GitIgnore: z.number(),
    PackageJsonScriptsAll: z.number(),
  }),
  createFingerprintAsync: z.function({
    input: [
      z.string(),
      z.object({
        platforms: z.array(platformSchema),
        silent: z.boolean(),
        sourceSkips: z.number(),
      }),
    ],
    output: z.promise(z.object({ sources: z.array(sourceSchema) })),
  }),
});

const configSchema = z.object({
  getConfig: z.function({
    input: [z.string(), z.object({ skipSDKVersionRequirement: z.boolean() })],
    output: z.object({
      exp: z.object({
        version: z.string(),
        platforms: z.array(z.string()),
      }),
    }),
  }),
});

function isPlatform(name: string): name is Platform {
  return platformSchema.safeParse(name).success;
}

/** One line per issue, under the path into the value where zod found it. */
function describe(error: z.core.$ZodError): string {
  return error.issues
    .map(({ path, message }) => `  \`${path.map(String).join(".")}\`: ${message}`)
    .join("\n");
}

/** Loads `name` from the `expo` the app installs, so the fingerprint follows the app's Expo SDK. */
function load<T>(root: string, name: string, schema: z.ZodMiniType<T>): T {
  const require = createRequire(join(root, "package.json"));
  let path: string;
  try {
    path = require.resolve(name);
  } catch (error) {
    throw new Error(
      `\`${name}\` does not resolve here; run native-fingerprint at the root of an Expo app.`,
      { cause: error },
    );
  }
  const loaded = schema.safeParse(require(path));
  if (!loaded.success) {
    throw new Error(
      `the app's \`${name}\` lacks what native-fingerprint calls on Expo SDK 57 and 58:\n${describe(loaded.error)}`,
      { cause: loaded.error },
    );
  }
  return loaded.data;
}

/** Calls into the app's `expo`, and names where what it returned breaks the Tool's schema. */
async function callExpo<T>(name: string, run: () => T | Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof z.core.$ZodError) {
      throw new Error(
        `the app's \`${name}\` returned what native-fingerprint cannot read:\n${describe(error)}`,
        { cause: error },
      );
    }
    throw error;
  }
}

/** The app's `version`, and the sources of its native surface on the platforms its config names. */
export async function readApp(root: string): Promise<{ version: string; sources: Source[] }> {
  const config = load(root, "expo/config", configSchema);
  const fingerprint = load(root, "expo/fingerprint", fingerprintSchema);

  // The config the store's users run: the app's script unsets the variant its config reads.
  const { exp } = await callExpo("expo/config", () =>
    config.getConfig(root, { skipSDKVersionRequirement: true }),
  );
  const platforms = exp.platforms.filter(isPlatform);
  if (platforms.length === 0) {
    throw new Error("the app config's `platforms` names neither `ios` nor `android`.");
  }

  const { DEFAULT_SOURCE_SKIPS, SourceSkips } = fingerprint;
  const { sources } = await callExpo("expo/fingerprint", () =>
    fingerprint.createFingerprintAsync(root, {
      platforms,
      silent: true,
      // `version` keys the record, and neither `.gitignore` nor `package.json` scripts reach a binary.
      sourceSkips:
        DEFAULT_SOURCE_SKIPS |
        SourceSkips.ExpoConfigVersions |
        SourceSkips.GitIgnore |
        SourceSkips.PackageJsonScriptsAll,
    }),
  );
  return {
    version: exp.version,
    sources: sources.map((source): Source =>
      "contents" in source
        ? { id: source.id, contents: source.contents.toString() }
        : { path: source.filePath, hash: source.hash },
    ),
  };
}
