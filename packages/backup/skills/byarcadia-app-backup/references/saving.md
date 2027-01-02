# Saving copies

Part of the `byarcadia-app-backup` skill. Read it to create the backup, save copies, show the switch
or "Copy now", ask whether to keep a copy, or leave rows out of a copy.

## Contents

- [createBackup](#createbackup)
- [The stored state](#the-stored-state)
- [start](#start)
- [save](#save)
- [setEnabled](#setenabled)
- [emptyTables and leaveOut](#emptytables-and-leaveout)
- [prepare](#prepare)
- [isBusy, isEmpty and newestAt](#isbusy-isempty-and-newestat)
- [The notice](#the-notice)
- [The question](#the-question)
- [The copy is a contract](#the-copy-is-a-contract)

## createBackup

`createBackup(options)` is called once, at module scope, as the Setup section of `SKILL.md` shows. It
asks there whether the app's database file opened, and never throws when it did not: the migration
gate draws its error screen. For the whole launch, such a backup then reads and replaces no row, and
deletes nothing on its own: `start` does nothing, and `save`, `restore` and `undoRestore` answer `busy` where they would read or
replace rows. The switch, `find` and the deletions work as ever. It takes:

| option        | what it is                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `connection`  | the app's one open expo-sqlite connection, `db.$client` with `@byarcadia-app/database`                                 |
| `sqlite`      | the app's expo-sqlite module, `import * as SQLite from "expo-sqlite"`                                                  |
| `cloud`       | react-native-cloud-storage's `CloudStorage`, in its default scope                                                      |
| `migrations`  | the default export of the app's drizzle-kit `migrations.js`                                                            |
| `emptyTables` | optional: tables a copy holds empty ([below](#emptytables-and-leaveout))                                               |
| `leaveOut`    | optional: deletes rows from a copy ([below](#emptytables-and-leaveout))                                                |
| `prepare`     | optional: the app's migrations and reads on a copy, before it replaces the data ([below](#prepare))                    |
| `isBusy`      | optional: while `true`, nothing is saved or brought back                                                               |
| `isEmpty`     | optional: while `true`, nothing is saved ([its default](#isbusy-isempty-and-newestat))                                 |
| `newestAt`    | optional: when the newest row was made, in epoch milliseconds                                                          |
| `storage`     | `{ read, write }` over the app's storage entry ([below](#the-stored-state))                                            |
| `appState`    | React Native's `AppState`                                                                                              |
| `onRestored`  | `(from: "copy" \| "undo") => void`: the connection holds other rows now; [may run twice](restoring.md#after-a-restore) |
| `onError`     | `(cause, { operation }) => void`: what no caller awaits, as the Errors section of `SKILL.md` lists                     |

It returns a `Backup`: `start` and `save` and `setEnabled` below; `find`, `changeCount`, `restore` and
`undoRestore` in [Bringing a copy back](restoring.md); `deleteAll`, `deleteCopies` and `forgetData`
in [Deleting copies](deleting.md). `save`, `restore`, `undoRestore`, `deleteAll` and the work of
`start` and `forgetData` run one at a time, in the order they came, so a save never reads a database
a restore writes. `find` and `deleteCopies` run at once.

The types `BackupConnection`, `BackupSQLiteModule` and `BackupCloud` list the calls the Package
makes, so expo-sqlite's connection and module and the SDK's `CloudStorage` fit as they are, and a
test hands in its own. The Package knows no table of the app by name: it reads the Drizzle table
`__drizzle_migrations`, SQLite's own header and list of tables, and whether a table holds a row.

## The stored state

The backup keeps its state in one entry of the app's storage, which `storage` reads and writes
whole. `backupStateSchema` parses it and `DEFAULT_BACKUP_STATE` is its default, as the Setup section
of `SKILL.md` shows. The key is part of what people stored: renaming it loses the choice.

| field            | what it holds                                                                      |
| ---------------- | ---------------------------------------------------------------------------------- |
| `isEnabled`      | the person's choice; `null` until they answer                                      |
| `installId`      | the name of this install's copies, made at its first save                          |
| `savedAt`        | when the last copy was handed to the cloud, in epoch milliseconds; `null` for none |
| `isPending`      | the data changed since the last copy, or that copy did not finish                  |
| `canUndoRestore` | the data from before the last restore may still be on the device                   |
| `restoreId`      | tells the next launch of a restore whose `onRestored` has not returned             |
| `unfinishedUndo` | tells the next launch of an undo whose `onRestored` has not returned               |

A settings screen reads it with `useStored("backup")`: the switch is `isEnabled === true`, and
`savedAt` says when the last copy went. Only the Package writes it; the app changes the switch with
`setEnabled`.

## start

`start()` runs once per launch, from a component mounted inside the migration gate, and returns the
function that stops it, the cleanup of a `useEffect`. At once it finishes a restore or an undo the
app closed in, or drops one that replaced nothing; it deletes what the undo of an earlier launch
kept; and it saves a copy when one is due, such as after a save that failed or rows that a crash
left behind.

From then on it saves a copy each time the app goes to the background, if a row changed since the
last copy. It notes the change at once, with the switch off too, so a launch after iOS closed the
app saves it, and a switch turned on later saves the rows written while it was off. A save in the
background that fails goes to `onError` as `save`, and the next one tries the same rows again.

## save

`save()` saves a copy now, for a "Copy now" row. It answers:

| kind          | what happened                                                                   | what the app does                    |
| ------------- | ------------------------------------------------------------------------------- | ------------------------------------ |
| `saved`       | the copy was handed to iCloud, which uploads it on its own; `backup` names it   | adds `backup` to the list it shows   |
| `off`         | the person has not agreed, or turned it off                                     | shows the switch                     |
| `unavailable` | iCloud is off on this iPhone, or signed out                                     | says so, and where to turn iCloud on |
| `busy`        | `isBusy` answered `true`, or the database file did not open; the copy stays due | nothing                              |
| `empty`       | the app holds no row worth a copy: an empty copy brings nothing back            | nothing                              |

`saved` never means uploaded: iCloud gives no word of that. A rejection, such as a full iCloud or a
`leaveOut` that threw, saves nothing and leaves the copy due; the app reports it and offers to try
again.

An install keeps its last two copies, in case the last one is damaged, and deletes its older ones
after each save. It never deletes the copy of another install: a second iPhone, or the install
before a reinstall. An old copy that stays goes to `onError` as `prune`, and the save still counts.

## setEnabled

`setEnabled(isEnabled)` turns the backup on or off. Off saves nothing more and keeps the copies;
[Deleting copies](deleting.md#deleteall) deletes them. Turning it on saves nothing at once: the next
background saves a copy when the copies are behind, and `save()` saves one now. A restore turns the backup on where the person never answered,
since bringing a copy back is an answer; a person who turned it off keeps it off.

## emptyTables and leaveOut

A copy holds every table and index of the file, and every row but these:

- `emptyTables: ["drafts"]`: the table is in the copy, with no row. Its rows are never read, so
  the copy costs what it holds, not what the file holds. Name the tables that are big and can be made
  again, or that belong to one phone.
- `leaveOut: (copy) => copy.execAsync("DELETE FROM notes WHERE deleted_at IS NOT NULL")`: deletes
  rows from the copy, in memory, with foreign keys off, and never from the app's connection. The
  copy is vacuumed after it, so no byte of a deleted row is in the file. Name the rows a person
  deleted and can still bring back with "Undo": the copy outlives the app, and nobody can take a row
  out of it later.

A throw from `leaveOut` saves nothing: `save()` rejects, and the copy stays due. With neither option,
the copy is the whole file, serialized as it is.

## prepare

`prepare(copy)` gets the copy in memory before it replaces the data, and throws on one the app cannot
use. It runs the app's migrations, since an older version of the app may have written the copy, and
reads the copy as the screens do. A copy it throws on is refused as `unreadable`, and the throw goes
to `onError` as `prepare`.

```ts
// src/db/prepare-copy.ts
import { createDatabase } from "@byarcadia-app/database";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import type { SQLiteDatabase } from "expo-sqlite";

import migrations from "./migrations/migrations";
import { listNotes } from "./queries/notes";
import * as schema from "./schema";

/** Brings a copy to the app's schema, and reads it as the screens do. */
export async function prepareCopy(connection: SQLiteDatabase): Promise<void> {
  const copy = createDatabase(connection, schema);
  // As at the app's start: a table made anew would take the rows that point at it along.
  copy.run("PRAGMA foreign_keys = OFF");
  await migrate(copy, migrations);
  copy.run("PRAGMA foreign_keys = ON");
  if (listNotes(copy).length === 0) {
    throw new Error("The copy holds no note");
  }
}
```

A copy that a later version of the app wrote is refused as `newer` before `prepare` runs: by its
name, and again by its `__drizzle_migrations` table.

## isBusy, isEmpty and newestAt

- `isBusy` answers `true` while the app writes work that is not finished, such as an import that
  writes its rows one by one. Nothing is saved or brought back meanwhile; a copy read as it turned busy
  is dropped, and the save waits for the next background.
- `isEmpty` answers `true` while the app holds nothing worth a copy. A new install then saves no
  empty copy that would be newer than the one of the install before, which the person wants back.
  By default it answers `true` while no table of the app holds a row, with the tables of `emptyTables`
  and of the migrations left out. Two kinds of row are worth no copy, and the default counts them: a
  default row, from a seed or a migration, and a row that `leaveOut` deletes. An app that has either
  passes an `isEmpty` of its own, which counts past them.
- `newestAt` returns when the newest row was made. A launch compares it with `savedAt` and saves a
  copy when a row is newer, such as one written just before a crash, which sent the app to no
  background.

## The notice

An app whose data is not sensitive shows a notice at the first start, as
[What the app decides](../SKILL.md#what-the-app-decides) says. Only its "OK" calls `setEnabled(true)`,
and the first copy waits for it. It shows while `isEnabled` is `null` and
`CloudStorage.isCloudAvailable()` answers `true`. Closed without the "OK" it changes nothing, and the
next start shows it again.

## The question

An app with sensitive data asks once whether to keep a copy in iCloud, as
[What the app decides](../SKILL.md#what-the-app-decides) says. The question waits for a moment that
went well and for iCloud, and gives way to any other prompt:

```ts
// src/modules/backup/question.ts
import { CloudStorage } from "react-native-cloud-storage";

import { captureException } from "@/infra/error-reporting";
import { getStored, setStored } from "@/infra/storage";

const ASK_DELAY_MS = 1500; // after the rating request's own second

/** Call after the moment, such as the return to the list after a saved entry. */
export function askOnce(show: () => void, isCovered: () => boolean): () => void {
  const isOpen = () => getStored("backup").isEnabled === null && !getStored("backupAsked");
  if (!isOpen()) {
    return () => {};
  }
  const timer = setTimeout(() => {
    void CloudStorage.isCloudAvailable().then(
      (isAvailable) => {
        if (isAvailable && !isCovered() && isOpen()) {
          setStored("backupAsked", true);
          show(); // its two answers call backup.setEnabled(true) or backup.setEnabled(false)
        }
      },
      (cause) => captureException(cause, { operation: "backup.ask" }),
    );
  }, ASK_DELAY_MS);
  return () => clearTimeout(timer);
}
```

The app sets `backupAsked` in `onRestored` too: a person who brought a copy back was asked enough.

## The copy is a contract

Every version of the Package reads every copy an earlier one wrote, whichever app version made it.
So the name and the format of a copy change only with a breaking release, which reads the old ones
too. The Package's tests read copies written by the code it was extracted from.

- **The name.** `backup_<createdAt>_<installId>_<schemaVersion>.db`, at the root of the SDK's default
  scope: `createdAt` in epoch milliseconds, `installId` of lowercase letters and digits,
  `schemaVersion` the `when` of the last migration the copy holds. `find` reads a copy from its name
  alone, with nothing downloaded, and leaves any other file out.
- **The format.** A SQLite 3 database file, as expo-sqlite serializes it: every table and index of
  the app's file with the Drizzle table `__drizzle_migrations`, with the tables of `emptyTables`
  empty and the rows `leaveOut` deleted gone. Its header may mark it as WAL. It is written with the
  MIME type `application/vnd.sqlite3`.
