# Deleting copies

Part of the `byarcadia-app-backup` skill. Read it to turn the backup off, delete the copies, or wire
"Delete all data".

## Contents

- [Off keeps the copies](#off-keeps-the-copies)
- [deleteAll](#deleteall)
- [deleteCopies](#deletecopies)
- [forgetData](#forgetdata)
- [Delete all data](#delete-all-data)
- [Copies left after a quit](#copies-left-after-a-quit)

## Off keeps the copies

`setEnabled(false)` saves nothing more and keeps every copy, so the person can still bring one back.
A settings screen that offers both says which is which: "Turn off" keeps the copies, "Delete copies"
deletes them.

## deleteAll

`deleteAll()` turns the backup off, then deletes the copies of every install the cloud lists: this
iPhone's, another iPhone's, and those of the install before a reinstall. It waits for the call ahead
of it, such as a save under way. It answers a `DeleteResult`:

- `{ kind: "deleted" }`: each copy the cloud listed is gone, and `savedAt` is `null`;
- `{ kind: "unavailable" }`: iCloud is off or signed out, the backup is off, and the copies stay.

It rejects with `CopiesNotListedError` when the cloud did not say what it holds: nobody knows
whether a copy is there, so the app says it could not check. Any other rejection means a copy it
listed stays; the others went. A copy deleted once is never offered again in this launch, though
iCloud may list it a while longer and refuse a second delete of it.

```ts
// src/modules/backup/delete-copies.ts
import { CopiesNotListedError } from "@byarcadia-app/backup";

import { captureException } from "@/infra/error-reporting";

import { backup } from "./backup";

/** What may be left: `unasked`, iCloud did not answer; `stayed`, a copy it listed is still there. */
export type CopiesLeft = "unasked" | "stayed" | null;

export async function deleteEveryCopy(): Promise<CopiesLeft> {
  try {
    const { kind } = await backup.deleteAll();
    return kind === "deleted" ? null : "unasked";
  } catch (cause) {
    captureException(cause, { operation: "backup.delete" });
    return cause instanceof CopiesNotListedError ? "unasked" : "stayed";
  }
}
```

The words after a failure differ for the two: `stayed` says a copy is still in iCloud, and `unasked`
says iCloud could not be asked, without claiming a copy where none is known. Both offer to try again.

## deleteCopies

`deleteCopies(paths)` deletes the copies at these paths at once, ahead of a save that waits, and
leaves the switch as it is. It rejects when one stays, after the others went; a second call with the
same paths asks only for the ones that stayed. It takes the paths of `find`, as
[Copies left after a quit](#copies-left-after-a-quit) does.

## forgetData

`forgetData()` is for an app that deletes its data. At once it turns the backup off, so no copy of
the rows goes out while they are deleted, and it ends a restore that still waits for the cloud, which
then answers `busy` and brings nothing back. Then it deletes what an "Undo" keeps, the rows from
before the last restore, which are the person's data too. It rejects when that file stays, and a
second call deletes it. The copies in iCloud stay: [deleteAll](#deleteall) deletes them.

## Delete all data

"Delete all data" deletes the copies in iCloud too, and its confirmation says so once the person has
a copy or the backup is on. With `@byarcadia-app/storage`'s `createDeletion`, the backup takes three
places:

- **`owners`.** The backup's entry is the app's: `forgetData` turns it off, and the entry keeps the
  install's name and that the copies may still be there. So are the entry of the copies left and
  the flag of the question.
- **A step before the rows.** It notes the copies the cloud listed, with the time of the deletion, in
  the entry of the copies left: a quit after the rows went still knows what to delete.
- **The step of the rows.** It calls `forgetData()` right before the wipe, in the same turn, and
  awaits it after, so no save copies the rows in between and no restore brings them back.

```ts
// src/modules/settings/delete-all-data/deletion.ts
export const deletion = createDeletion({
  markKey: "@my-app/deletion",
  owners: { backup: "app", copiesLeft: "app", backupAsked: "app" /* … */ },
  steps: [
    { name: "copies", run: noteCopiesLeft },
    {
      name: "rows",
      run: async () => {
        const forgetting = backup.forgetData();
        try {
          wipeDatabase(db, { reseed: seed.run });
        } finally {
          await forgetting;
        }
      },
    },
  ],
  resume: () => setStored("copiesLeft", null), // the data stays, and so do its copies
  report: (step, cause) => deletionFailure(step, cause),
});
```

Once `deletion.run()` resolves, the app calls `deleteEveryCopy()`: iCloud may take its time, and the
data on the iPhone is gone already. On success it sets the entry of the copies left to `null`. On a
failure it tells the person and offers to try again; a person who closes that alert leaves the copies
there, so it sets the entry to `null` too. A quit is no answer.

## Copies left after a quit

At the next launch, once the deletion has finished, the app deletes what the entry of the copies left
still names, with `find` and `deleteCopies`. It deletes the paths it noted, and never a copy made
after the deletion. A copy it had not noted but whose `createdAt` is before the time of the deletion,
such as one another iPhone uploaded late, is in doubt: clocks differ, so it goes only once the person
agrees.

```ts
// src/modules/backup/copies-left.ts
import { type BackupFile, CopiesNotListedError, type FoundBackups } from "@byarcadia-app/backup";

import { backup } from "./backup";

type Left = { askedAt: number; paths: string[] };

/** Deletes the copies noted before a quit, and those in doubt once `isAgreed`. */
export async function deleteLeft({ askedAt, paths }: Left, isAgreed: boolean) {
  let found: FoundBackups;
  try {
    found = await backup.find();
  } catch (cause) {
    throw new CopiesNotListedError(cause);
  }
  if (found.kind === "unavailable") {
    return { rest: [], failure: "unasked" as const };
  }
  const isNoted = ({ path }: BackupFile) => paths.includes(path);
  const isInDoubt = (copy: BackupFile) => !isNoted(copy) && copy.createdAt <= askedAt;
  const goes = (copy: BackupFile) => isNoted(copy) || (isAgreed && isInDoubt(copy));

  await backup.deleteCopies(found.backups.filter(goes).map(({ path }) => path));
  const rest = found.backups.filter((copy) => !goes(copy));
  return { rest, failure: rest.some(isInDoubt) ? ("stayed" as const) : null };
}
```

When nothing is left, the entry goes back to `null`; a copy in doubt asks the person, and their yes
runs it again with `isAgreed`.
