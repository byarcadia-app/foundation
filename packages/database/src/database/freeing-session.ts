import type { drizzle } from "drizzle-orm/expo-sqlite/driver";
import { ExpoSQLitePreparedQuery, ExpoSQLiteSession } from "drizzle-orm/expo-sqlite/session";
import { NoopLogger } from "drizzle-orm/logger";
import type { RelationalSchemaConfig, TablesRelationalConfig } from "drizzle-orm/relations";
import type { SQLiteSyncDialect } from "drizzle-orm/sqlite-core/dialect";
import type { PreparedQueryConfig } from "drizzle-orm/sqlite-core/session";

/** The connection the app opens once with expo-sqlite's `openDatabaseSync`. */
export type Connection = Parameters<typeof drizzle>[0];

type Statement = ReturnType<Connection["prepareSync"]>;
type QueryConfig = Omit<PreparedQueryConfig, "run">;
type PrepareParameters = Parameters<ExpoSQLiteSession<never, never>["prepareQuery"]>;
type RunParameters = Parameters<ExpoSQLitePreparedQuery["run"]>;

/**
 * A query that frees its statement once it has run: what Drizzle returns no longer reads from it. A
 * later run goes to another query, which `queryForLaterRun` prepares.
 */
class FreeingQuery<T extends QueryConfig> extends ExpoSQLitePreparedQuery<T> {
  #statement: Statement | undefined;
  readonly #queryForLaterRun: () => ExpoSQLitePreparedQuery<T>;

  constructor(
    statement: Statement,
    [query, fields, executeMethod, isResponseInArrayMode, customResultMapper]: PrepareParameters,
    queryForLaterRun: () => ExpoSQLitePreparedQuery<T>,
  ) {
    super(
      statement,
      query,
      new NoopLogger(),
      fields,
      executeMethod,
      isResponseInArrayMode,
      customResultMapper,
    );
    this.#statement = statement;
    this.#queryForLaterRun = queryForLaterRun;
  }

  override run(...values: RunParameters): ReturnType<ExpoSQLitePreparedQuery["run"]> {
    return this.#statement
      ? this.#thenFree(() => super.run(...values))
      : this.#queryForLaterRun().run(...values);
  }

  override all(...values: RunParameters): T["all"] {
    return this.#statement
      ? this.#thenFree(() => super.all(...values))
      : this.#queryForLaterRun().all(...values);
  }

  override get(...values: RunParameters): T["get"] {
    return this.#statement
      ? this.#thenFree(() => super.get(...values))
      : this.#queryForLaterRun().get(...values);
  }

  override values(...values: RunParameters): T["values"] {
    return this.#statement
      ? this.#thenFree(() => super.values(...values))
      : this.#queryForLaterRun().values(...values);
  }

  #thenFree<Result>(run: () => Result): Result {
    let result: Result;
    try {
      result = run();
    } catch (error) {
      try {
        this.#free();
      } catch {
        // SQLite frees the statement and repeats the failure of the run, which is thrown below.
      }
      throw error;
    }
    // A write with rows left to read commits here, so a failure of this one is the query's.
    this.#free();

    return result;
  }

  /** `all` and `get` read through `values`, which has freed the statement by the time they do. */
  #free(): void {
    const statement = this.#statement;
    this.#statement = undefined;
    statement?.finalizeSync();
  }
}

/**
 * Drizzle's expo-sqlite session, but for the statements: Drizzle prepares one for each query and
 * frees none, so SQLite holds them until the connection closes. This one frees a query's statement
 * once it has run, and leaves one made with `.prepare()` to its owner.
 */
export class FreeingSession<
  TFullSchema extends Record<string, unknown>,
  TSchema extends TablesRelationalConfig,
> extends ExpoSQLiteSession<TFullSchema, TSchema> {
  readonly #connection: Connection;

  constructor(
    connection: Connection,
    dialect: SQLiteSyncDialect,
    schema: RelationalSchemaConfig<TSchema>,
  ) {
    super(connection, dialect, schema);
    this.#connection = connection;
  }

  override prepareOneTimeQuery(
    ...parameters: PrepareParameters
  ): ExpoSQLitePreparedQuery<PreparedQueryConfig> {
    return this.#prepareFreeing(parameters, () => this.prepareOneTimeQuery(...parameters));
  }

  override prepareQuery<T extends QueryConfig>(
    ...parameters: PrepareParameters
  ): ExpoSQLitePreparedQuery<T> {
    const [, , , , customResultMapper] = parameters;
    const prepareOwned = () => super.prepareQuery<T>(...parameters);
    if (customResultMapper === undefined) {
      return prepareOwned();
    }

    // Only `db.query` has a mapper, and Drizzle prepares its reads as it does its `.prepare()`.
    // A second run tells the two apart, since only an owner makes one: its statement then stays.
    let owned: ExpoSQLitePreparedQuery<T> | undefined;

    return this.#prepareFreeing<T>(parameters, () => (owned ??= prepareOwned()));
  }

  #prepareFreeing<T extends QueryConfig>(
    parameters: PrepareParameters,
    queryForLaterRun: () => ExpoSQLitePreparedQuery<T>,
  ): ExpoSQLitePreparedQuery<T> {
    const [{ sql }] = parameters;

    return new FreeingQuery<T>(this.#connection.prepareSync(sql), parameters, queryForLaterRun);
  }
}
