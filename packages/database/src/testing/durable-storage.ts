import type { DatabaseSync, SQLInputValue, SQLOutputValue } from "node:sqlite";

type Row = Record<string, SQLOutputValue | undefined>;

type Cursor = {
  toArray: () => Row[];
  raw: () => { toArray: () => SQLOutputValue[][] };
  next: () => IteratorResult<Row>;
};

/** The storage of a Durable Object, as far as Drizzle's `durable-sqlite` driver calls it. */
export type DurableStorage = {
  sql: { exec: (query: string, ...params: SQLInputValue[]) => Cursor };
  transactionSync: <T>(callback: () => T) => T;
};

function exec(database: DatabaseSync, query: string, params: SQLInputValue[]): Cursor {
  const statement = database.prepare(query);
  statement.setReturnArrays(true);
  // Each row is an array now, which node:sqlite still types as a record: a join repeats a name.
  const values = statement.all(...params).map((row) => Object.values(row));
  const names = statement.columns().map((column) => column.name);
  const rows = values.map((value) =>
    Object.fromEntries(names.map((name, index) => [name, value[index]])),
  );
  const iterator = rows.values();

  return {
    toArray: () => rows,
    raw: () => ({ toArray: () => values }),
    next: () => iterator.next(),
  };
}

/** Dresses a `node:sqlite` connection as that storage, with a savepoint per transaction level. */
export function durableStorage(database: DatabaseSync): DurableStorage {
  let depth = 0;

  return {
    sql: { exec: (query, ...params) => exec(database, query, params) },
    transactionSync: (callback) => {
      const savepoint = `test_db_${depth}`;
      database.exec(`SAVEPOINT ${savepoint}`);
      depth += 1;
      try {
        const result = callback();
        database.exec(`RELEASE ${savepoint}`);
        return result;
      } catch (error) {
        database.exec(`ROLLBACK TO ${savepoint}`);
        database.exec(`RELEASE ${savepoint}`);
        throw error;
      } finally {
        depth -= 1;
      }
    },
  };
}
