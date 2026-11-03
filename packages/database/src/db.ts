import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";

/**
 * What a query function takes as its first parameter: a synchronous Drizzle database over the app's
 * schema. The run result stays open, so the device database, a transaction and the test database
 * all satisfy it, and one function runs inside and outside `db.transaction`.
 */
export type Db<TSchema extends Record<string, unknown>> = BaseSQLiteDatabase<
  "sync",
  unknown,
  TSchema
>;
