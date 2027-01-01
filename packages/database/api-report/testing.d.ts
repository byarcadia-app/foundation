import { DatabaseSync } from "node:sqlite";
import { t as Db } from "./db.js";
type TestDb<TSchema extends Record<string, unknown>> = {
  /** The Drizzle database, typed as the app's query functions take it. */
  db: Db<TSchema>;
  /** The raw connection, for SQL a test runs past Drizzle. */
  sqlite: DatabaseSync;
};
type OlderTestDb<TSchema extends Record<string, unknown>> = TestDb<TSchema> & {
  /**
   * Runs the migrations the database lacks as `MigrationGate` runs them on the device. It rejects
   * with what the gate reports as `"migrate"`: a migration that failed, which rolls back, or a
   * foreign key the migrations broke, whose rows stay.
   */
  migrate: () => Promise<void>;
};
/**
 * A fresh in-memory database at the app's latest migration, with foreign keys on as on the device.
 * It reads the journal and the `.sql` files drizzle-kit writes into `migrationsFolder`.
 */
export declare function openTestDb<TSchema extends Record<string, unknown>>(schema: TSchema, migrationsFolder: string): Promise<TestDb<TSchema>>;
/**
 * A fresh in-memory database as the first `applied` migrations of the folder left it, for a test of
 * a later one: write the old rows through `sqlite`, as `schema` names the latest columns, then call
 * `migrate`.
 */
export declare function openOlderTestDb<TSchema extends Record<string, unknown>>(schema: TSchema, migrationsFolder: string, { applied }: {
  applied: number;
}): Promise<OlderTestDb<TSchema>>;
export type { OlderTestDb, TestDb };