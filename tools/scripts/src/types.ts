import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import * as z from "zod/mini";

// A function schema parses to a function that checks its arguments and its result on each call.

/** What `expo-router/internal/testing` exports that this command calls. */
const RouterTesting = z.object({
  requireContext: z.function({
    input: [z.string(), z.boolean(), z.instanceof(RegExp)],
    output: z.unknown(),
  }),
});

/** What `expo-router/_ctx-shared` exports that this command reads. */
const CtxShared = z.object({ EXPO_ROUTER_CTX_IGNORE: z.instanceof(RegExp) });

/** What the typed-routes generator of `@expo/router-server` exports that this command calls. */
const TypedRoutes = z.object({
  getTypedRoutesDeclarationFile: z.function({
    input: [z.unknown(), z.object({})],
    output: z.optional(z.string()),
  }),
});

const Declaration = z.string().check(z.minLength(1));

/** The exports of module `id` as `schema` reads them, or an error that names the module. */
function parseModule<Schema extends z.ZodMiniType>(
  load: NodeJS.Require,
  id: string,
  schema: Schema,
): z.infer<Schema> {
  const found = schema.safeParse(load(id));
  if (!found.success) {
    throw new Error(`${id} is not a module this command reads: ${z.prettifyError(found.error)}`);
  }
  return found.data;
}

/**
 * `bascripts types`: writes the three gitignored declaration files the typecheck reads. Only the
 * dev server writes them otherwise, and CI has none: `.expo/types/router.d.ts` from `src/app`,
 * `expo-env.d.ts`, and `src/uniwind-types.d.ts` from `src/global.css`.
 */
export function types(root: string): number {
  // `expo-router` owns its router server, so resolve through it, never from the root.
  const fromRoot = createRequire(join(root, "package.json"));
  const fromRouter = createRequire(fromRoot.resolve("expo-router"));

  const { requireContext } = parseModule(fromRouter, "expo-router/internal/testing", RouterTesting);
  const { EXPO_ROUTER_CTX_IGNORE } = parseModule(fromRouter, "expo-router/_ctx-shared", CtxShared);
  const { getTypedRoutesDeclarationFile } = parseModule(
    fromRouter,
    "@expo/router-server/build/typed-routes/generate",
    TypedRoutes,
  );

  const routes = requireContext(join(root, "src", "app"), true, EXPO_ROUTER_CTX_IGNORE);
  const declaration = Declaration.safeParse(getTypedRoutesDeclarationFile(routes, {}));
  if (!declaration.success) {
    throw new Error("expo-router produced no route declarations.");
  }

  const typesDir = join(root, ".expo", "types");
  mkdirSync(typesDir, { recursive: true });
  writeFileSync(join(typesDir, "router.d.ts"), declaration.data);
  writeFileSync(join(root, "expo-env.d.ts"), '/// <reference types="expo/types" />\n');
  console.log("types: expo-env.d.ts and .expo/types/router.d.ts written.");

  // Uniwind's declarations type every `className`; Metro writes them on start, and CI has no Metro.
  const uniwind = spawnSync(
    join(root, "node_modules", ".bin", "uniwind"),
    ["generate-artifacts", "--css", "./src/global.css", "--dts", "./src/uniwind-types.d.ts"],
    { cwd: root, stdio: "inherit" },
  );
  if (uniwind.error) {
    throw new Error(`cannot run \`uniwind\` from node_modules/.bin: ${uniwind.error.message}`);
  }
  if (uniwind.status !== 0) {
    console.error("types: uniwind generate-artifacts failed.");
    return uniwind.status ?? 1;
  }
  console.log("types: src/uniwind-types.d.ts written.");
  return 0;
}
