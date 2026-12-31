---
"@byarcadia-app/database": minor
---

`wipeDatabase(db, { reseed? })` deletes all of the person's rows and their bytes. It empties every
table but the applied migrations and writes the default rows in one transaction, then runs `VACUUM`
and truncates the WAL, so the deleted text is in neither file. A full-text index needs a rebuild in `reseed`. A throw before the commit keeps every
row. After a later one the rows are gone, and it can run again.

```ts
wipeDatabase(db, { reseed: seed.run });
queryClient.clear();
```
