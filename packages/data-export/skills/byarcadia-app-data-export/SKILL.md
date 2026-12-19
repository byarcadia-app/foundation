---
name: byarcadia-app-data-export
description: "@byarcadia-app/data-export: a versioned JSON file a person exports through the share sheet and imports back, with a zod schema for its payload that tells a newer, an older and an unreadable file apart. Use when the app adds a backup, export or import of the person's data, or bumps @byarcadia-app/data-export to a version with breaking changes."
---

# @byarcadia-app/data-export

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/data-export`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app lets a person export their data as a JSON file through the share sheet, and import it
  back from a file they pick.
- It must tell a file from a newer app version apart from a damaged one.

The app's import plan, its merge and the step from an older file to the current shape stay in the
app. The Package syncs nothing: data leaves the device only in the file the person shares.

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

export async function exportData(now = new Date()) {
  const data = await readAppData(db);
  const { shared } = await exportDataFile({
    fileName: `my-app-${now.toISOString().slice(0, 10)}.json`,
    payload: toBackup(data), // typed from the schema: a `Map` or an older shape does not compile
    now,
  });

  if (shared) {
    track("data_exported");
  }
}
```

```ts
// src/modules/backup/import.ts
import { importDataFile } from "./data-file";

export async function importData() {
  const imported = await importDataFile();
  switch (imported.kind) {
    case "readable":
      return mergeData(db, planBackup(imported.data)); // the app's own plan and merge
    case "older":
      return mergeData(db, planBackup(upgradeBackupV1(imported.data))); // the app turns it into the current shape
    default:
      return imported; // "canceled"; "newer": ask the person to update; "unreadable": say the file is damaged
  }
}
```

<!-- /README.md#setup -->

## Topic files

- [`references/exporting.md`](references/exporting.md): open it when the app declares the file with `createDataFile`, changes its version or schema, or calls `exportDataFile`.
- [`references/importing.md`](references/importing.md): open it when the app calls `importDataFile` or handles one of its results.
- [`references/testing.md`](references/testing.md): open it when the app tests an export or an import.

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

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
