import { createDatabase } from "@byarcadia-app/database";
import { openDatabaseSync } from "expo-sqlite";

// The first table adds `./schema` and passes it here.
/** The app's one connection: import `db`, never call `openDatabaseSync` a second time. */
export const db = createDatabase(() => openDatabaseSync("starter.db"), {});
