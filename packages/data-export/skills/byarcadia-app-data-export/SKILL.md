---
name: byarcadia-app-data-export
description: Set up, use and upgrade @byarcadia-app/data-export, the file a person exports and imports back in a byArcadia Expo Router app. The app passes expo-file-system in and declares the file once, its version and the zod schema of its payload; the Package writes the envelope and a versioned JSON file into a directory of its own in the cache, opens the share sheet, deletes the directory, picks a JSON file, and reads it, telling a newer version, an older one and an unreadable file apart. The app keeps its import plan and merge. Use when the app adds a backup, export or import of the person's data, or bumps @byarcadia-app/data-export to a version with breaking changes.
---

# @byarcadia-app/data-export

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/data-export`. Its README sections below are copied from that
version's README.

## When to reach for it

- The app lets a person export their data as a JSON file through the share sheet, and import it
  back from a file they pick.
- It must tell a file from a newer app version apart from a damaged one.

Do not put the app's import plan, its merge or the step from an older file to the current shape in
the Package: they stay in the app. A
copy in iCloud belongs to a Package of its own (ADR 0010).

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/data-export`, `zod` and `expo-file-system`;
   - the app's data layer, for what an export holds and how an import merges.
2. Install with pnpm, as the Install section below shows. `expo-file-system` is a native module, so
   the development build needs a rebuild before it runs.
3. Create the file once with `createDataFile`: the app's `expo-file-system` module, the version
   number and the zod schema of the payload alone, never `version` or `exportedAt`.
4. A new shape is a new version, never an edit: files already written keep their shape. Keep the
   schema of each whole earlier file in `older`, and step it up to the current shape in the app.
5. Export through `exportDataFile`; import through `importDataFile`, then the app's own plan and
   merge.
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
| `react-native`  | >= 0.88 |
| `zod`           | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs expo-file-system and passes the module in. The Package never imports it: the SDK's
peer is all of `expo`, so its version follows the app's Expo SDK. The app builds the data it
exports and merges the data it imports; the Package holds neither.

```ts
// src/modules/backup/data-file.ts
import { createDataFile } from "@byarcadia-app/data-export";
import * as fileSystem from "expo-file-system";
import * as z from "zod/mini";

// The current payload only: the Package writes `version` and `exportedAt` and strips them on read.
const backup = z.object({ notes: z.array(note) });

// The whole file the first version wrote, whose `version` is a string.
const backupV1 = z.object({
  version: z.literal("1.0"),
  data: z.object({ notes: z.array(noteV1) }),
});

export const { exportDataFile, importDataFile } = createDataFile({
  fileSystem,
  version: 2,
  schema: backup,
  older: backupV1,
});
```

```ts
// src/modules/backup/export.ts
import { exportDataFile } from "./data-file";

export async function exportJournal(now = new Date()) {
  const journal = await getJournal(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    payload: toBackup(journal), // typed from the schema: a `Map` or an older shape does not compile
    now,
  });

  if (shared) {
    track("journal_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { importDataFile } from "./data-file";

export async function importJournal() {
  const imported = await importDataFile();
  switch (imported.kind) {
    case "readable":
      return mergeJournal(db, planBackup(imported.data)); // the app's own plan and merge
    case "older":
      return mergeJournal(db, planBackup(upgradeBackupV1(imported.data))); // the app turns it into the current shape
    default:
      return imported; // "canceled"; "newer": ask the person to update; "unreadable": say the file is damaged
  }
}
```

<!-- /README.md#setup -->

<!-- README.md#createdatafile -->

## createDataFile

`createDataFile({ fileSystem, version, schema, older? })` returns `{ exportDataFile, importDataFile }`.

| field        | type                   |                                                                                               |
| ------------ | ---------------------- | --------------------------------------------------------------------------------------------- |
| `fileSystem` | module                 | the app's expo-file-system module, whole: `Directory`, `File`, `Paths.cache`, `pickFileAsync` |
| `version`    | `number`               | the version of the shape the app writes, a whole number                                       |
| `schema`     | zod 4 schema           | the current payload only, an object; no `version` or `exportedAt`                             |
| `older`      | zod 4 schema, optional | the whole file an earlier version wrote; a union when there are several                       |

Schemas come through `zod/v4/core`, so any zod 4 schema works, `zod/mini` included.

### The envelope

The Package owns the envelope `{ version, exportedAt }`. It writes it ahead of the payload and
strips it before `schema` sees the file, so `schema` describes the payload and nothing else. A
`version` or `exportedAt` in the payload is overwritten on export and stripped on import, so
`schema` must not declare either field.

### exportDataFile

`exportDataFile({ fileName, payload, now? })` takes:

| field      | type              |                                                                                 |
| ---------- | ----------------- | ------------------------------------------------------------------------------- |
| `fileName` | `string`          | the name the person sees in the share sheet, `.json` included                   |
| `payload`  | `z.input<schema>` | the app's data; a `Map`, or a typed shape of an older version, fails to compile |
| `now`      | `Date`, optional  | the time written as `exportedAt`; defaults to now                               |

- The file holds `{ version, exportedAt, ...payload }` as indented JSON.
- The file keeps the name the app gave it, in a directory of its own inside the cache, unique to
  the call. Two exports of one file name never delete each other's file. The file is not encrypted,
  so the Package deletes the whole directory in a `finally`, once the sheet closes, whether the
  share succeeded or threw. The copies that remain are the ones the person chose to keep.
- It resolves `{ shared: boolean }`: `true` when the person shared the file, `false` when they
  dismissed the sheet. Android reports every close as a share. The app tracks the event, if it has
  one.

<!-- /README.md#createdatafile -->

<!-- README.md#importdatafile -->

## importDataFile

`importDataFile()` opens the system picker for a JSON file and resolves one of:

| result                       | when                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `{ kind: "canceled" }`       | the person backed out of the picker                                                 |
| `{ kind: "readable", data }` | the file's `version` is the current one and `schema` parses its payload             |
| `{ kind: "older", data }`    | any other file that `older` parses whole                                            |
| `{ kind: "newer" }`          | the file's `version` is a whole number greater than the current one                 |
| `{ kind: "unreadable" }`     | the text is not JSON, or the schema refuses the file, or there is no `older` for it |

- A file of a later version reads as `newer` before any schema sees it, so an app that has not
  updated says "update", never "damaged".
- `data` of `readable` is the output of `schema`, so a `transform` or a default applies. `data` of
  `older` is the output of `older` for the whole file; its `version` need not be a number, as a
  first shape's `"1.0"` was. Turning it into the current shape stays the app's.
- A file parses whole or not at all: a partly damaged backup is suspect, and no part of it is
  returned.
- `exportedAt` is not in the result.

<!-- /README.md#importdatafile -->

<!-- README.md#errors -->

## Errors

The Package reports nothing and shows nothing; it has no `onError`. `importDataFile` throws nothing
for a bad file: it is a result, and the app shows a message for `newer` and for `unreadable`.

A throw from the app's expo-file-system module or from the share sheet reaches the caller of
`exportDataFile` or `importDataFile`: a failed write or share, or a picker that fails. The
directory of an export is deleted first. The app reports it, with `error-reporting` or its own
handler, and shows its own message.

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
