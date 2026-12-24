import { createDatabase } from "@byarcadia-app/database";
import { openDatabaseSync } from "expo-sqlite";

/** The app's one connection: import `db`, never call `openDatabaseSync` a second time. */
export const sqlite = openDatabaseSync("starter.db");

// The first table adds `./schema` and passes it here.
export const db = createDatabase(sqlite, {});
