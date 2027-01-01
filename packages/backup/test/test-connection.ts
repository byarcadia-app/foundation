import { DatabaseSync } from "node:sqlite";

import { z } from "zod";

const rowSchema = z.record(z.string(), z.union([z.string(), z.number()]).nullable()).nullable();
type Row = NonNullable<z.infer<typeof rowSchema>>;

/** An expo-sqlite connection, as far as the backup calls it, over `node:sqlite`. */
export class TestConnection {
  isOpen = true;
  readonly raw: DatabaseSync;
  readonly databasePath: string;
  constructor(path = ":memory:") {
    this.databasePath = path;
    this.raw = new DatabaseSync(path);
  }
  async getAllAsync(source: string): Promise<Row[]> {
    return z.array(rowSchema.unwrap()).parse(this.raw.prepare(source).all());
  }
  async execAsync(source: string): Promise<void> {
    this.raw.exec(source);
  }
  execSync(source: string): void {
    this.raw.exec(source);
  }
  async runAsync(source: string, params: string[]): Promise<{ changes: number }> {
    return { changes: Number(this.raw.prepare(source).run(...params).changes) };
  }
  getFirstSync(source: string): Row | null {
    return rowSchema.parse(this.raw.prepare(source).get() ?? null);
  }
  async serializeAsync(): Promise<Uint8Array> {
    return this.raw.serialize();
  }
  async closeAsync(): Promise<void> {
    // The undo database is opened by name again, so the test keeps every connection.
    this.isOpen = false;
  }
}

const memoryCopy = (bytes: Uint8Array): Uint8Array => {
  const copy = new Uint8Array(bytes);
  copy[18] = 1;
  copy[19] = 1;
  return copy;
};

/** What expo-sqlite's `backupDatabaseSync` does: the rows of `to` become those of `from`. */
export function copyRows(from: TestConnection, to: TestConnection): void {
  to.raw.deserialize(memoryCopy(from.raw.serialize()));
}
