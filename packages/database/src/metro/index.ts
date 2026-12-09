// Runs only on Node, under Metro; imports nothing that loads React Native.
import { resolve } from "node:path";

import { migrationsCacheVersion } from "./migrations-cache-version.ts";

/** The part of a Metro config `withMigrations` reads, so any version of Metro's types fits. */
type MetroConfigLike = {
  cacheVersion?: string;
  projectRoot?: string;
  resolver?: { sourceExts?: readonly string[] };
};

type WithMigrationsOptions = {
  /** The folder of drizzle-kit's `.sql` files: absolute, or relative to the config's `projectRoot`. */
  migrations: string;
};

/** The config `withMigrations` returns: the input, with the two settings it writes. */
type WithMigrations<TConfig extends MetroConfigLike> = TConfig & {
  cacheVersion: string;
  resolver: { sourceExts: readonly string[] };
};

/**
 * Wires the app's Drizzle migrations into a Metro config: `sql` joins the source extensions, and a
 * hash of the migrations joins the cache version. It returns a new config and leaves the input as
 * it was, so it composes inside the app's other wrappers; Uniwind's stays the outermost.
 */
export function withMigrations<TConfig extends MetroConfigLike>(
  config: TConfig,
  { migrations }: WithMigrationsOptions,
): WithMigrations<TConfig> {
  const folder = resolve(config.projectRoot ?? process.cwd(), migrations);
  const hash = migrationsCacheVersion(folder);
  const sourceExts = config.resolver?.sourceExts ?? [];

  return {
    ...config,
    cacheVersion: config.cacheVersion === undefined ? hash : `${config.cacheVersion}:${hash}`,
    resolver: {
      ...config.resolver,
      sourceExts: sourceExts.includes("sql") ? sourceExts : [...sourceExts, "sql"],
    },
  };
}

export type { MetroConfigLike, WithMigrations, WithMigrationsOptions };
