import { mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

/** The directory the generator writes into, relative to the app. */
const typesDirectory = join(".expo", "types");

/** Where `expo start` writes the route types, relative to the app. */
export const declaration: string = join(typesDirectory, "router.d.ts");

/** The expo-router plugin's options, which `expo start` hands the generator whole. */
type RouterOptions = { readonly root?: string };

/** The fields of the app config this Tool reads. */
type AppConfig = {
  readonly experiments?: { readonly typedRoutes?: boolean };
  readonly extra?: { readonly router?: RouterOptions };
};

/** The calls this Tool makes on `expo/config`. */
type ConfigModule = { getConfig: (projectRoot: string) => { exp: unknown } };

/** The calls this Tool makes on `@expo/router-server/build/typed-routes`. */
type TypedRoutes = {
  regenerateDeclarations: (outputDir: string, options: RouterOptions) => void;
};

function isRouterOptions(value: unknown): value is RouterOptions {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("root" in value) || value.root === undefined || typeof value.root === "string")
  );
}

function isExtra(value: unknown): value is AppConfig["extra"] {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("router" in value) || value.router === undefined || isRouterOptions(value.router))
  );
}

function isExperiments(value: unknown): value is AppConfig["experiments"] {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("typedRoutes" in value) ||
      value.typedRoutes === undefined ||
      typeof value.typedRoutes === "boolean")
  );
}

function isAppConfig(value: unknown): value is AppConfig {
  return (
    typeof value === "object" &&
    value !== null &&
    (!("experiments" in value) ||
      value.experiments === undefined ||
      isExperiments(value.experiments)) &&
    (!("extra" in value) || value.extra === undefined || isExtra(value.extra))
  );
}

function isConfigModule(value: unknown): value is ConfigModule {
  return (
    typeof value === "object" &&
    value !== null &&
    "getConfig" in value &&
    typeof value.getConfig === "function"
  );
}

function isTypedRoutes(value: unknown): value is TypedRoutes {
  return (
    typeof value === "object" &&
    value !== null &&
    "regenerateDeclarations" in value &&
    typeof value.regenerateDeclarations === "function"
  );
}

/** A started run of Expo's generator. */
export type Generation = {
  /** Whether the generator wrote the file; ask once Node has nothing left to run. */
  written: () => boolean;
};

/**
 * Where the app's routes live, picked as `expo start` picks it: the plugin's `root`, else `src/app`
 * when it exists, else `app`.
 */
function routesDirectory(projectRoot: string, options: RouterOptions): string {
  if (options.root !== undefined) {
    const root = resolve(projectRoot, options.root);
    const fromApp = relative(projectRoot, root);
    if (fromApp === ".." || fromApp.startsWith(`..${sep}`) || isAbsolute(fromApp)) {
      throw new Error(
        `the expo-router plugin's root, ${options.root}, is outside the app. Set it to a path inside it.`,
      );
    }
    return root;
  }
  const src = join(projectRoot, "src", "app");
  return statSync(src, { throwIfNoEntry: false })?.isDirectory() === true
    ? src
    : join(projectRoot, "app");
}

function modifiedAt(path: string): number | undefined {
  const stats = statSync(path, { throwIfNoEntry: false });
  return stats?.isFile() === true ? stats.mtimeMs : undefined;
}

/**
 * Starts the generator `expo start` runs on the app at `projectRoot`, resolved as `@expo/cli`
 * resolves it: through the app's `expo`, then `@expo/cli`. It writes after a debounce.
 */
export function generateRouteTypes(projectRoot: string): Generation {
  const fromApp = createRequire(join(projectRoot, "package.json"));
  let expoManifest: string;
  try {
    expoManifest = fromApp.resolve("expo/package.json");
  } catch (cause) {
    throw new Error(`${projectRoot} has no expo installed. Install expo and expo-router.`, {
      cause,
    });
  }
  const fromExpo = createRequire(expoManifest);
  const fromCli = createRequire(fromExpo.resolve("@expo/cli/package.json"));

  const config: unknown = fromApp("expo/config");
  if (!isConfigModule(config)) {
    throw new Error("expo/config has no getConfig");
  }
  const { exp } = config.getConfig(projectRoot);
  if (!isAppConfig(exp)) {
    throw new Error(
      "the app config's experiments, extra or extra.router is not an object, experiments.typedRoutes is not a boolean, or extra.router.root is not a string",
    );
  }
  if (exp.experiments?.typedRoutes !== true) {
    throw new Error(
      "the app config leaves experiments.typedRoutes off, so expo start writes no route types. Set it to true.",
    );
  }
  const options = exp.extra?.router ?? {};

  // The generator reads the routes from this variable as it loads.
  process.env.EXPO_ROUTER_APP_ROOT = routesDirectory(projectRoot, options);
  const typedRoutes: unknown = fromCli("@expo/router-server/build/typed-routes");
  if (!isTypedRoutes(typedRoutes)) {
    throw new Error("@expo/router-server has no regenerateDeclarations");
  }

  const outputDir = join(projectRoot, typesDirectory);
  mkdirSync(outputDir, { recursive: true });
  const path = join(projectRoot, declaration);
  const before = modifiedAt(path);
  typedRoutes.regenerateDeclarations(outputDir, options);

  return {
    written: () => {
      const after = modifiedAt(path);
      return after !== undefined && after !== before;
    },
  };
}
