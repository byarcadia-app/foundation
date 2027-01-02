# Bringing a copy back

Part of the `byarcadia-app-backup` skill. Read it to list the copies, bring one back, or offer "Undo"
after it.

## Contents

- [find](#find)
- [Choosing a copy](#choosing-a-copy)
- [restore](#restore)
- [After a restore](#after-a-restore)
- [undoRestore](#undorestore)
- [A restore or an undo the app closed in](#a-restore-or-an-undo-the-app-closed-in)

## find

`find()` asks the cloud for the copies of every install of this person, whatever the switch says,
and answers a `FoundBackups`:

- `{ kind: "found", backups }`: each a `BackupFile`, newest first, read from its name alone:
  `path`, `createdAt` in epoch milliseconds, `installId` and `schemaVersion`. A copy this launch
  deleted stays out, though iCloud may list it a while longer.
- `{ kind: "unavailable" }`: iCloud is off on this iPhone, or signed out.

It rejects when the cloud fails to list its folder. Right after an install, iCloud may answer
`unavailable` or list no copy for a while, then list one: a screen that offers a copy asks again every
few seconds while it is in view, and reports a failure that goes on once.

```ts
// src/modules/backup/use-copies.ts
const { data } = useQuery({
  queryKey: ["backup", "found"],
  queryFn: () => backup.find(),
  refetchInterval: isWatching ? 5000 : false,
  retry: true,
  retryDelay: 5000,
});
```

## Choosing a copy

Each install names its own copies, and a reinstall is a new install. So the list of a person who
reinstalled holds the copies of the install before, beside the ones of this install. Show the
newest copy of each install, and never take the copy of another install in place of one that did not
open: it holds other data.

```ts
// src/modules/backup/choose-copy.ts
import type { BackupFile } from "@byarcadia-app/backup";

/** The newest copy of each install, the newest first. */
export function newestOfEach(newestFirst: readonly BackupFile[]): BackupFile[] {
  return newestFirst.filter(
    ({ installId }, index) =>
      newestFirst.findIndex((copy) => copy.installId === installId) === index,
  );
}

/** The newest copy of one install that did not fail to open; all failed, it starts over. */
export function chooseCopy(
  newestFirst: readonly BackupFile[],
  installId: string,
  damagedPaths: readonly string[],
): BackupFile | null {
  const own = newestFirst.filter((copy) => copy.installId === installId);
  return own.find(({ path }) => !damagedPaths.includes(path)) ?? own[0] ?? null;
}
```

## restore

A restore puts every row of the copy in the place of the data, and never joins the two. So the app
asks first when it holds rows, in a destructive confirmation that names the day of the copy, and
reads `changeCount()` as it asks. It hands that count to `restore(backup, agreedChanges)`: the person
agreed to lose the data as it was then, and a row written since stops the restore. With no rows to
lose, the app reads `changeCount()` and restores without a question.

`restore` refuses a copy a later version of the app wrote, one that is damaged, and one the app's
`prepare` throws on. Otherwise it keeps the data for "Undo", replaces the rows, turns the backup on
where the person never answered, and calls `onRestored("copy")`. It answers a `RestoreResult`; in
each case but `restored` the data stays as it was:

| kind         | what happened                                                                                                    | what the app does                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `restored`   | the rows are the copy's                                                                                          | [After a restore](#after-a-restore)                                             |
| `newer`      | a later version of the app wrote it                                                                              | asks the person to update the app                                               |
| `unreadable` | the file is damaged, or `prepare` threw on it                                                                    | says so, and offers the copy before it of the same install                      |
| `busy`       | `isBusy`, a "Delete all data" or an "Undo" came while the copy was on its way, or the database file did not open | nothing: what the person did meanwhile, or the gate's error screen, says enough |
| `changed`    | a row was written since the person agreed                                                                        | asks again, with a fresh `changeCount()`                                        |

A rejection, such as a copy that did not download or SQLite that copied nothing, leaves the data as
it was. The app reports it and offers to try again. The person agreed already: the second try passes
the same count, and asks again only when `changeCount()` moved since.

## After a restore

`onRestored("copy")` runs once the rows are the copy's. The ids of the data before may name other rows
now, so the app forgets all it read:

- it resets its query cache, such as `queryClient.resetQueries()`;
- it closes each screen and notice that holds the id of a row, such as a detail screen or the "Undo"
  of a deleted row, which would change or delete another row;
- it sets anew what it keeps beside the rows and counts from them, such as a count of free entries,
  and keeps what it had for an "Undo";
- it settles the question whether to keep a copy, as [The question](saving.md#the-question) says.

Then it offers "Undo" in a notice with the day of the copy. A throw from `onRestored` goes to
`onError` as `restored`, the restore still stands, and no launch calls it again.

`onRestored("copy")` may run twice for one restore: an app that closed before it returned gets it
again at the next launch. So each step above must be safe to run a second time: set what is counted
from the rows, never add to what it held. The Package waits for nothing the app starts there: an app
that closes after `onRestored` returned gets no second call.

## undoRestore

`undoRestore(agreedChanges?)` puts back the data from before the last restore, with the switch as the
person had it, and calls `onRestored("undo")`. It answers an `UndoResult`:

| kind       | what happened                                                                | what the app does                              |
| ---------- | ---------------------------------------------------------------------------- | ---------------------------------------------- |
| `restored` | the data from before the restore is back                                     | closes the screens that hold a row id          |
| `none`     | there is nothing to put back: another launch came, or "Delete all data"      | nothing                                        |
| `busy`     | `isBusy` answered `true`, or the database file did not open                  | says it cannot undo now, and keeps the notice  |
| `changed`  | a row was written since the restore, or since the count the person agreed to | asks again, and passes a fresh `changeCount()` |

Without `agreedChanges`, a row written since the restore stops it. Only the last restore is undone:
it puts back the data as it was just before that restore. What an undo keeps lives until the
next launch, whose `start()` deletes it, so the notice that offers it may stay until the person
closes it. A rejection keeps the restored rows and the undo, and a second try may succeed: the app
keeps offering "Undo".

A throw from `onRestored("undo")` goes to `onError` as `restored`, the rows stay undone, and no
launch calls it again. It may run twice for one undo: an app that closed before it returned gets it
again at the next launch. So what the app does there must be safe to run a second time, as
[after a restore](#after-a-restore).

## A restore or an undo the app closed in

iOS may close the app in the middle of a restore. The next launch's `start()` tells from the file
whether the rows were replaced. When they were, it finishes the restore: the switch turns on where
the person never answered, and `onRestored("copy")` runs, a second time if the app closed inside it.
When they were not, the data is the one from before. Either way, nothing of the undo stays.

The same holds for an app closed in an undo. When the rows from before the restore are back, the
next launch's `start()` puts the switch as the person had it, unless they chose anew since, and
calls `onRestored("undo")`, a second time if the app closed inside it. When they are not, the rows
of the restore stay. Either way, there is nothing left to undo.

A launch over a database file that does not open settles nothing and keeps the undo's file: the next
launch whose file opens does both.
