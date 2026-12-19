# A full wipe

Part of the `byarcadia-app-database` skill. Read it to delete all of the person's data.

## A full wipe

A wipe, such as a settings button that deletes all data, deletes every row in one transaction, then
clears the query cache:

```ts
// src/modules/settings/delete-all-data.ts
import { db } from "@/db/client";
import { items, lists } from "@/db/schema";
import { seed } from "@/db/seed";
import { queryClient } from "@/infra/query-client";

export function deleteAllData(): void {
  db.transaction((tx) => {
    tx.delete(items).run();
    tx.delete(lists).run();
    seed.run(tx);
  });
  queryClient.clear();
}
```

- One transaction: a throw rolls back every delete, so the person keeps all of their data or none
  of it. The throw reaches the caller, which reports it and tells the person nothing was deleted.
- `queryClient.clear()` runs after the commit. A screen still mounted keeps its rows until it
  renders again, so the caller then moves to a screen that mounts after the wipe, such as the app's
  first screen with `router.replace`.
- The seed's flag still reads `true`, so the wipe writes the defaults itself: `seed.run(tx)` inside
  its transaction.
