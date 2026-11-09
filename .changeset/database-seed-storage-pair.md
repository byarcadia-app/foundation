---
"@byarcadia-app/database": minor
---

**Breaking:** `Seed` takes its flag as one `storage: { read, write }` pair, in place of `isSeeded` and `markSeeded`. The gate calls `write(true)` after the run. `SeedStorage` types the pair.

```diff
  export const seed: Seed<typeof schema> = {
-   isSeeded: () => getStored("databaseSeeded"),
-   markSeeded: () => setStored("databaseSeeded", true),
+   storage: {
+     read: () => getStored("databaseSeeded"),
+     write: (isSeeded) => setStored("databaseSeeded", isSeeded),
+   },
    run: (tx) => {},
  };
```
