/**
 * Reads the size in bytes of one of the database's files, by what follows its name: `""` for the
 * main file and `"-wal"` for its WAL. It reads 0 for a file that is not there.
 */
export type FileSize = (suffix: "" | "-wal") => number;

/** SQLite's own limit: it reads a main file of a single byte as empty too. */
const EMPTY_FILE_BYTES = 1;

/**
 * Throws for a WAL whose main file is gone or empty. SQLite takes such a file for a new database, and
 * its first read deletes the WAL, with the last rows in it, and reports nothing. An app that passes
 * no `fileSize` gets no look.
 */
export function refuseOrphanedWal(fileSize: FileSize | undefined): void {
  if (fileSize === undefined) {
    return;
  }
  if (fileSize("") <= EMPTY_FILE_BYTES && fileSize("-wal") > 0) {
    throw new Error(
      "The database file is gone or empty, and its WAL still holds rows, which SQLite would delete",
    );
  }
}
