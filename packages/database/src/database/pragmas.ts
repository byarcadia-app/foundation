/** SQLite ships with foreign keys off, per connection: without it an `onDelete: "cascade"` does nothing. */
export const FOREIGN_KEYS_ON = "PRAGMA foreign_keys = ON;";

/** Takes effect outside a transaction only: inside one, SQLite leaves the setting as it is. */
export const FOREIGN_KEYS_OFF = "PRAGMA foreign_keys = OFF;";

/** Each commit appends to the log rather than copying pages out first. Sticky per file. */
export const JOURNAL_MODE_WAL = "PRAGMA journal_mode = WAL;";

/** Copies the log into the file and cuts it to no bytes. It answers `busy` first: 1 when it could not. */
export const EMPTY_THE_WAL = "PRAGMA wal_checkpoint(TRUNCATE);";
