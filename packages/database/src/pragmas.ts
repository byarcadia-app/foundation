/** SQLite ships with foreign keys off, per connection: without it an `onDelete: "cascade"` does nothing. */
export const FOREIGN_KEYS_ON = "PRAGMA foreign_keys = ON;";

/** Each commit appends to the log rather than copying pages out first. Sticky per file. */
export const JOURNAL_MODE_WAL = "PRAGMA journal_mode = WAL;";
