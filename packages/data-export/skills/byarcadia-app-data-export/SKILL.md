---
name: byarcadia-app-data-export
description: Set up, use and upgrade @byarcadia-app/data-export, the file a person exports and imports back in a byArcadia Expo Router app. The app passes expo-file-system in, keeps its own schema, import plan and merge; the Package writes a versioned JSON file into a directory of its own in the cache, opens the share sheet, deletes the directory, picks a JSON file, and reads it with the app's zod schema, telling a newer version from an unreadable file. Use when the app adds a backup, export or import of the person's data, or bumps @byarcadia-app/data-export to a version with breaking changes.
---

# @byarcadia-app/data-export

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/data-export`. Its README sections below are copied from that
version's README.

## When to reach for it

- The app lets a person export their data as a JSON file through the share sheet, and import it
  back from a file they pick.
- It must tell a file from a newer app version apart from a damaged one.

Do not put the app's schema, its import plan or its merge in the Package: they stay in the app. A
copy in iCloud belongs to a Package of its own (ADR 0010).

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/data-export`, `zod` and `expo-file-system`;
   - the app's data layer, for what an export holds and how an import merges.
2. Install with pnpm, as the Install section below shows. `expo-file-system` is a native module, so
   the development build needs a rebuild before it runs.
3. Create the instance once with the app's `expo-file-system` module.
4. Write the zod schema of the whole file, `version` and `exportedAt` included, and the version
   number. A new shape is a new version with a step up to the current one, never an edit: files
   already written keep their shape.
5. Export through `exportDataFile`; import through `pickDataFile`, `readDataFile`, then the app's
   own plan and merge.
6. Show a message for `newer` ("update the app") and one for `unreadable`; report a throw.
7. Run the app's type check and tests, then the app: export, share, and import the file back.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/data-export zod
pnpm expo install expo-file-system
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency | version |
| --------------- | ------- |
| `react-native`  | >= 0.86 |
| `zod`           | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-file-system and passes the module in. The Package never imports it: the SDK's
peer is all of `expo`, so its version follows the app's Expo SDK. The app builds the data it
exports and merges the data it imports; the Package holds neither.

```ts
// src/utils/data-export.ts
import { createDataExport } from "@byarcadia-app/data-export";
import * as fileSystem from "expo-file-system";

export const { exportDataFile, pickDataFile } = createDataExport({ fileSystem });
```

```ts
// src/modules/backup/export.ts
import { exportDataFile } from "@/utils/data-export";

export const BACKUP_VERSION = 2;

export async function exportJournal(now = new Date()) {
  const journal = await getJournal(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    version: BACKUP_VERSION,
    payload: toBackup(journal),
    now,
  });

  if (shared) {
    track("journal_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { readDataFile } from "@byarcadia-app/data-export";
import { z } from "zod";

import { pickDataFile } from "@/utils/data-export";

// The whole file, `version` and `exportedAt` included. A union reads an older shape too.
const backup = z.object({
  version: z.literal(2),
  exportedAt: z.iso.datetime(),
  notes: z.array(note),
});

export async function importJournal() {
  const picked = await pickDataFile();
  if (picked.kind === "canceled") {
    return { kind: "canceled" };
  }

  const read = readDataFile(picked.text, { version: BACKUP_VERSION, schema: backup });
  if (read.kind !== "readable") {
    return read; // "newer": ask the person to update; "unreadable": say the file is damaged
  }

  return mergeJournal(db, planBackup(read.data)); // the app's own plan and merge
}
```

<!-- /README.md#setup -->

<!-- README.md#createdataexport -->

## createDataExport

`createDataExport({ fileSystem })` returns `{ exportDataFile, pickDataFile }`. `fileSystem` is the
app's expo-file-system module, whole: the Package calls `Directory`, `File`, `Paths.cache` and
`File.pickFileAsync`.

`exportDataFile(options)` takes:

| field      | type             |                                                               |
| ---------- | ---------------- | ------------------------------------------------------------- |
| `fileName` | `string`         | the name the person sees in the share sheet, `.json` included |
| `version`  | `number`         | the version of the shape the app writes, a whole number       |
| `payload`  | `object`         | the app's data, whatever JSON holds                           |
| `now`      | `Date`, optional | the time written as `exportedAt`; defaults to now             |

- The file holds `{ version, exportedAt, ...payload }` as indented JSON. A `version` or
  `exportedAt` in `payload` is overwritten.
- The file keeps the name the app gave it, in a directory of its own inside the cache, unique to
  the call. Two exports of one file name never delete each other's file. The file is not encrypted,
  so the Package deletes the whole directory in a `finally`, once the sheet closes, whether the
  share succeeded or threw. The copies that remain
  are the ones the person chose to keep.
- It resolves `{ shared: boolean }`: `true` when the person shared the file, `false` when they
  dismissed the sheet. Android reports every close as a share. The app tracks the event, if it has
  one.

`pickDataFile()` opens the system picker for a JSON file and resolves `{ kind: "canceled" }` when
the person backs out, or `{ kind: "picked", text }` with the file's text, for `readDataFile`.

<!-- /README.md#createdataexport -->

<!-- README.md#readdatafile -->

## readDataFile

`readDataFile(text, { version, schema })` parses the text of a file and returns one of:

| result                       | when                                                            |
| ---------------------------- | --------------------------------------------------------------- |
| `{ kind: "readable", data }` | the schema parses the whole file; `data` is the schema's output |
| `{ kind: "newer" }`          | the file's `version` is a whole number greater than `version`   |
| `{ kind: "unreadable" }`     | the text is not JSON, or the schema refuses the file            |

- `version` is the newest the app reads. A file of a later one reads as `newer` before the schema
  sees it, so an app that has not updated says "update", never "damaged".
- `schema` is any zod 4 schema of the whole file, `version` and `exportedAt` included. Its output
  reaches the app as `data`, so a `transform` or a default applies. One union of each shape the app
  has ever written reads the older files; its version need not be a number, as a first shape's
  `"1.0"` was.
- A file parses whole or not at all: a partly damaged backup is suspect, and no part of it is
  returned.

<!-- /README.md#readdatafile -->

<!-- README.md#errors -->

## Errors

The Package reports nothing and shows nothing; it has no `onError`. `readDataFile` throws nothing:
a bad file is a result, and the app shows a message for `newer` and for `unreadable`.

A throw from the app's expo-file-system module or from the share sheet reaches the caller of
`exportDataFile` or `pickDataFile`: a failed write or share, or a picker that fails. The directory
of an export is deleted first. The app reports it, with `error-reporting` or its own handler, and
shows its own message.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/data-export/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/data-export@<version>`. While the Package
   is 0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
