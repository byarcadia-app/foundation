import type { ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite/driver";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";
import { type ReactNode, useEffect, useRef, useState } from "react";

import type { Db } from "#src/db.ts";

/** The object drizzle-kit writes to `migrations.js` under `driver: "expo"`. */
export type Migrations = Parameters<typeof useMigrations>[1];

/** The app's first-launch rows, and the flag in the app's storage that says they were written. */
export type Seed<TSchema extends Record<string, unknown>> = {
  /** Reads the app's flag. */
  isSeeded: () => boolean;
  /** Writes the app's flag, after the run. */
  markSeeded: () => void;
  /**
   * Writes the default rows inside the gate's transaction. It returns `undefined`, not `void`, so
   * an async run, whose writes would land after the commit, fails the type check.
   */
  run: (db: Db<TSchema>) => undefined;
};

export type MigrationGateProps<TSchema extends Record<string, unknown>> = {
  /** The app's database, from `createDatabase`. */
  db: Db<TSchema>;
  /** The default export of the app's `migrations.js`. */
  migrations: Migrations;
  /** Called once for each throw of a failed step: the app reports it and hides its splash screen. */
  onError: (cause: unknown, context: { operation: "migrate" | "seed" }) => void;
  /** The app's own screen for a failed migration. */
  renderError: (error: Error) => ReactNode;
  /** Runs once, after the migrations, while its flag reads false. */
  seed?: Seed<TSchema>;
  children: ReactNode;
};

/**
 * Holds the app's tree back until its migrations, and its seed, have run: it renders nothing while
 * they run, and the children once they are done. It renders no UI of its own.
 */
export function MigrationGate<TSchema extends Record<string, unknown>>({
  db,
  migrations,
  onError,
  renderError,
  seed,
  children,
}: MigrationGateProps<TSchema>): ReactNode {
  // SAFETY: `useMigrations` calls only the dialect and session every synchronous Drizzle SQLite
  // database carries; its type names the Expo driver alone, which the test database is not.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const { success, error } = useMigrations(db as ExpoSQLiteDatabase<TSchema>, migrations);
  // Read as the gate mounts: from the second launch on, the children render with the migrations.
  const [isSeeded, setIsSeeded] = useState(() => seed?.isSeeded() ?? true);
  // The app's `onError` may be a new function at each render; the error is reported once.
  const reported = useRef<Error>(undefined);

  useEffect(() => {
    if (error === undefined || reported.current === error) {
      return;
    }
    reported.current = error;
    onError(error, { operation: "migrate" });
  }, [error, onError]);

  useEffect(() => {
    if (!success || isSeeded || seed === undefined) {
      return;
    }
    try {
      db.transaction((tx) => {
        seed.run(tx);
      });
    } catch (cause) {
      onError(cause, { operation: "seed" });
    } finally {
      // Written after a failure too: the app opens without its defaults rather than retrying a bad
      // row at every launch.
      try {
        seed.markSeeded();
      } catch (cause) {
        onError(cause, { operation: "seed" });
      }
      setIsSeeded(true);
    }
  }, [db, seed, onError, success, isSeeded]);

  if (error !== undefined) {
    return renderError(error);
  }

  if (!success || !isSeeded) {
    return null;
  }

  return children;
}
