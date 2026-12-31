import type { Db } from "./db.ts";
import type { Connection } from "./freeing-session.ts";

/** Why the file of a database did not open, for each one `createDatabase` could not open. */
const failures = new WeakMap<object, Error>();

export function setOpenFailure<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
  error: Error,
): void {
  failures.set(db, error);
}

/** Why the file of this database did not open; `undefined` once it has. */
export function openFailureOf<TSchema extends Record<string, unknown>>(
  db: Db<TSchema>,
): Error | undefined {
  return failures.get(db);
}

/** Stands in for the connection of a file that did not open: each query throws the reason. */
export function refusingConnection(error: Error): Connection {
  const refuse = () => {
    throw error;
  };

  const calls: Pick<Connection, "execSync" | "prepareSync"> = {
    execSync: refuse,
    prepareSync: refuse,
  };

  // SAFETY: Drizzle's expo-sqlite driver and the Package call these two only. `$client` is this
  // stand-in when `openDatabaseSync` threw, and then no connection exists to hand out.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return calls as Connection;
}
