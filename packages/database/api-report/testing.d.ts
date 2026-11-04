import { t as Db } from "./db.js";
import { DatabaseSync } from "node:sqlite";
type TestDb<TSchema extends Record<string, unknown>> = {
  /** The Drizzle database, typed as the app's query functions take it. */
  db: Db<TSchema>;
  /** The raw connection, for SQL a test runs past Drizzle. */
  sqlite: DatabaseSync;
};
/**
 * A fresh in-memory database at the app's latest migration, with foreign keys on as on the device.
 * It reads the journal and the `.sql` files drizzle-kit writes into `migrationsFolder`.
 */
export declare function openTestDb<TSchema extends Record<string, unknown>>(schema: TSchema, migrationsFolder: string): Promise<TestDb<TSchema>>;
export type { TestDb };