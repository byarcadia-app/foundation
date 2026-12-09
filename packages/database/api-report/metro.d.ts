/** The part of a Metro config `withMigrations` reads, so any version of Metro's types fits. */
type MetroConfigLike = {
  cacheVersion?: string;
  projectRoot?: string;
  resolver?: {
    sourceExts?: readonly string[];
  };
};
type WithMigrationsOptions = {
  /** The folder of drizzle-kit's `.sql` files: absolute, or relative to the config's `projectRoot`. */
  migrations: string;
};
/** The config `withMigrations` returns: the input, with the two settings it writes. */
type WithMigrations<TConfig extends MetroConfigLike> = TConfig & {
  cacheVersion: string;
  resolver: {
    sourceExts: readonly string[];
  };
};
/**
 * Wires the app's Drizzle migrations into a Metro config: `sql` joins the source extensions, and a
 * hash of the migrations joins the cache version. It returns a new config and leaves the input as
 * it was, so it composes inside the app's other wrappers; Uniwind's stays the outermost.
 */
export declare function withMigrations<TConfig extends MetroConfigLike>(config: TConfig, { migrations }: WithMigrationsOptions): WithMigrations<TConfig>;
export type { MetroConfigLike, WithMigrations, WithMigrationsOptions };