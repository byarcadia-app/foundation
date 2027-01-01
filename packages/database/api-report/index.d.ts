import { ExpoSQLiteDatabase, drizzle } from "drizzle-orm/expo-sqlite/driver";
import "drizzle-orm/expo-sqlite/session";
import "drizzle-orm/relations";
import "drizzle-orm/sqlite-core/dialect";
import "drizzle-orm/sqlite-core/session";
import { t as Db } from "./db.js";
import { ReactNode } from "react";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import { QueryClientConfig } from "@tanstack/react-query";
/** The connection the app opens once with expo-sqlite's `openDatabaseSync`. */
type Connection = Parameters<typeof drizzle>[0];
/**
 * Reads the size in bytes of one of the database's files, by what follows its name: `""` for the
 * main file and `"-wal"` for its WAL. It reads 0 for a file that is not there.
 */
type FileSize = (suffix: "" | "-wal") => number;
type CreateDatabaseOptions = {
  /**
   * Reads the size of the database's files before anything opens them. With it, a WAL whose main file
   * is gone or empty is a file that does not open; without it, SQLite deletes that WAL.
   */
  fileSize?: FileSize;
};
/**
 * Turns on the app connection's pragmas and returns the Drizzle database over it, which frees the
 * statement of each query once it has run. Given a function that opens the connection, it never
 * throws for a file that does not open: `MigrationGate` reports it, and each query throws it.
 */
export declare function createDatabase<TSchema extends Record<string, unknown>>(connectionOrOpen: Connection | (() => Connection), schema: TSchema, { fileSize }?: CreateDatabaseOptions): ExpoSQLiteDatabase<TSchema> & {
  $client: Connection;
};
/** The object drizzle-kit writes to `migrations.js` under `driver: "expo"`. */
type Migrations = Parameters<typeof migrate>[1];
/** Where the app keeps the flag that says the first-launch rows were written. */
type SeedStorage = {
  read: () => boolean;
  write: (isSeeded: boolean) => void;
};
/** The app's first-launch rows, and the flag in the app's storage that says they were written. */
type Seed<TSchema extends Record<string, unknown>> = {
  /** The app's flag: read before the run, written `true` after it. */
  storage: SeedStorage;
  /**
   * Writes the default rows inside the gate's transaction. It returns `undefined`, not `void`, so
   * an async run, whose writes would land after the commit, fails the type check.
   */
  run: (db: Db<TSchema>) => undefined;
};
type MigrationGateProps<TSchema extends Record<string, unknown>> = {
  /** The app's database, from `createDatabase`. */
  db: Db<TSchema>;
  /** The default export of the app's `migrations.js`. */
  migrations: Migrations;
  /**
   * Called once for each throw of a failed step, and for a foreign key the check finds broken after
   * the migrations: the app reports it, and hides its splash screen on `"open"` and `"migrate"`.
   */
  onError: (cause: unknown, context: {
    operation: "open" | "migrate" | "seed";
  }) => void;
  /** The app's own screen for a file that did not open or a failed migration. */
  renderError: (error: Error) => ReactNode;
  /** Runs once, after the migrations, while its flag reads false. */
  seed?: Seed<TSchema>;
  children: ReactNode;
};
/**
 * Holds the app's tree back until its migrations, and its seed, have run: it renders nothing while
 * they run, and the children once they are done. Over a file that did not open it runs nothing and
 * renders the app's error screen. It renders no UI of its own.
 */
export declare function MigrationGate<TSchema extends Record<string, unknown>>({ db, migrations, onError, renderError, seed, children }: MigrationGateProps<TSchema>): ReactNode;
/**
 * Options for the app's own `QueryClient` over a local database. A local read that fails fails again,
 * so its error shows at once. A read costs little, so a cached one is stale at once: a mount and the
 * app's return to the foreground read the rows again.
 */
export declare const queryClientOptions: QueryClientConfig;
/**
 * Tells TanStack Query when the app comes back to the foreground, which React Native never reports
 * to it on its own, so a query that went stale in the background refetches. Mount it once.
 */
export declare function useAppStateFocus(): void;
type WipeOptions<TSchema extends Record<string, unknown>> = {
  /**
   * Writes the app's default rows in the wipe's transaction. It returns `undefined`, not `void`, so
   * an async one, whose writes would land after the commit, fails the type check.
   */
  reseed?: (tx: Db<TSchema>) => undefined;
};
/**
 * Deletes every row but the applied migrations, and its bytes from the file and its log; the words
 * of a full-text index need a rebuild in `reseed`. A throw before the commit keeps every row; after
 * a later one the rows are gone, and it can run again.
 */
export declare function wipeDatabase<TSchema extends Record<string, unknown>>(db: Db<TSchema>, { reseed }?: WipeOptions<TSchema>): void;
export type { CreateDatabaseOptions, Db, MigrationGateProps, Migrations, Seed, SeedStorage, WipeOptions };