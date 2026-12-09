import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A hash of the `.sql` files in `folder`, each read in name order. Babel inlines them into
 * `migrations.js`, and Metro keys that file's cached transform by its own content, so an edited
 * migration needs a changed cache version to reach the bundle.
 */
export function migrationsCacheVersion(folder: string): string {
  const hash = createHash("sha1");

  // `filter` returns a new array, so `sort` leaves nothing else reordered.
  const names = readdirSync(folder)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const name of names) {
    hash.update(name).update(readFileSync(join(folder, name)));
  }

  return `migrations-${hash.digest("hex")}`;
}
