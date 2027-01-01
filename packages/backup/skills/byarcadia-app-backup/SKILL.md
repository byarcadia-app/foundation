---
name: byarcadia-app-backup
description: '@byarcadia-app/backup: copies of the app''s SQLite database in the person''s own iCloud, saved after a change and brought back after a reinstall or on a new iPhone, with an undo. Use when the app adds an iCloud backup, a backup switch or a "Copy now" row in settings, the question whether to keep a copy, the screen that brings a copy back, what "Delete all data" does to the copies, or the privacy texts and entitlement iCloud needs; when it tests any of that; or when it bumps @byarcadia-app/backup to a version with breaking changes. A file the person exports and imports is byarcadia-app-data-export.'
---

# @byarcadia-app/backup

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/backup`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app keeps its data in one SQLite file, with `@byarcadia-app/database`, and the data is worth
  more than a fresh start: weeks of entries nobody can write again. Deleting the app deletes the
  file, and the iPhone's own backup does not bring it back into an app installed again.
- The person keeps the copy in their own iCloud: no account, no server, nothing byArcadia can read.

Reach for `@byarcadia-app/data-export` instead for a file the person exports through the share sheet
and imports back, which they move themselves. An app may have both. Sync between two devices is
neither: the Package brings one copy back in place of the data, and never joins two.

## Set it up in an Expo Router app

An app made with `pnpm new-app --backup` is wired already, and its
`docs/agents/backup.md` says what is left: what a copy holds, the screens to draw and the deletion. Any other app takes these steps in order; the Setup section below holds the code they put in it.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first: `package.json`, for `@byarcadia-app/backup`, `react-native-cloud-storage`,
   `expo-sqlite` and `@byarcadia-app/database`; `app.config.ts`, for the plugins and the bundle
   identifier of each variant; `src/db/`, for the connection, the migrations and the tables; and
   `src/infra/storage/index.ts`.
2. Settle [what the app decides](#what-the-app-decides) with the dev before any code: what stays out
   of a copy, and whether a notice or a question comes before the first one. The answers shape the
   options below.
3. Install with pnpm, as the Install section below shows. The SDK is a native module with an
   entitlement, so the development build needs a rebuild before it runs.
4. Add the config plugin, the storage entry and the Module, as the Setup section below shows. Name
   the tables whose rows stay on the device in `emptyTables`, and delete the rows that must not
   leave it in `leaveOut`. Give `prepare` the app's migrations, as
   [Saving copies](references/saving.md#prepare) shows.
5. Mount the component that calls `start()` once, inside the migration gate, so it runs over a
   migrated database.
6. Build the settings rows, the notice or the question, the screen that brings a copy back and the
   deletion from the Topic files below, with the app's own words and alerts.
7. With `@byarcadia-app/error-reporting`, add the Package's operations, as [Errors](#errors) lists
   them, to the app's list of operations.
8. Run the app's type check and tests, then the app. List for the dev what only an iPhone with
   iCloud shows, as [What only a phone shows](#what-only-a-phone-shows) says.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/backup react-native-cloud-storage zod
pnpm expo install expo-sqlite
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency              | version |
| ---------------------------- | ------- |
| `react-native-cloud-storage` | ^3.3.0  |
| `zod`                        | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app adds the SDK's config plugin, which gives the app the iCloud entitlement and a container of
its own, `iCloud.<bundleIdentifier>`. The Package never imports expo-sqlite, whose own peer is all
of `expo`, nor the SDK: the app hands both in
([ADR 0007](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0007-the-consumer-app-owns-every-vendor-sdk.md)).

```ts
// app.config.ts
plugins: ["react-native-cloud-storage"],
```

```ts
// src/infra/storage/index.ts
import { backupStateSchema, DEFAULT_BACKUP_STATE } from "@byarcadia-app/backup";

export const { getStored, setStored, useStored } = createStorage(mmkv, {
  backup: { key: "@my-app/backup", schema: backupStateSchema, default: DEFAULT_BACKUP_STATE },
});
```

```ts
// src/modules/backup/backup.ts
import { createBackup } from "@byarcadia-app/backup";
import * as SQLite from "expo-sqlite";
import { AppState } from "react-native";
import { CloudStorage } from "react-native-cloud-storage";

import { db, migrations, prepareCopy } from "@/db";
import { captureException } from "@/infra/error-reporting";
import { queryClient } from "@/infra/query-client";
import { getStored, setStored } from "@/infra/storage";

export const backup = createBackup({
  connection: db.$client,
  sqlite: SQLite,
  cloud: CloudStorage,
  migrations,
  emptyTables: ["drafts"], // rows that stay on the device: the copy holds the table empty
  leaveOut: (copy) => copy.execAsync("DELETE FROM notes WHERE deleted_at IS NOT NULL"),
  prepare: prepareCopy, // the app's migrations and reads, on the copy in memory
  storage: { read: () => getStored("backup"), write: (state) => setStored("backup", state) },
  appState: AppState,
  onRestored: () => void queryClient.resetQueries(),
  onError: (cause, { operation }) => captureException(cause, { operation: `backup.${operation}` }),
});
```

```tsx
// src/modules/backup/backup-saving.tsx
import { useEffect } from "react";

import { backup } from "./backup";

/** Mounted once, inside the migration gate: saves as the person leaves the app. */
export function BackupSaving() {
  useEffect(() => backup.start(), []);
  return null;
}
```

Nothing leaves the device before the person's "OK" to a notice, or their yes to a question where the
data is sensitive: that answer calls `backup.setEnabled(true)`, and a copy the person brings back
answers too. Until then, and while the app's tables hold no row, nothing is saved.

`createBackup` is safe at module scope: over a database file that did not open it throws nothing, saves
and restores nothing, and leaves the error screen to the migration gate.

<!-- /README.md#setup -->

## What the app decides

The Package holds no words and asks nobody. Each of these is the app's, and the dev answers it once,
in the spec of the feature.

- **What leaves the device.** A copy holds every table and row but those the app names. Name in
  `emptyTables` what is big and can be made again, or belongs to one phone, such as a cache or a
  setting of this device; delete in `leaveOut` the rows a person deleted and can still bring back with "Undo":
  a copy outlives the app, and nobody takes a row out of it later. App Review Guideline 5.1.3 keeps
  personal health information out of iCloud: health data stays out of the copy, or the app's notes
  for App Review say what the copy holds.
- **A notice or a question.** Nothing leaves the device before the person's "OK" to a notice, or their
  yes to a question where the data is sensitive. `isEnabled` is `null` until that answer calls
  `setEnabled`, or until they bring a copy back, which answers too. Nothing is saved before a `true`,
  and no launch turns the backup on by itself. Data
  that tells something about the person, such as a diary, health or money, takes the question. Other
  data takes the notice, at the first start: it says that a copy goes to their iCloud and where the
  switch is, and comes again at the next start when it was closed without its "OK". A switch the
  person turned off stays off, through a restore and an undo.
- **When to ask the question.** Once, after a moment that went well, such as the return to the list
  after the first entry was saved; never over another prompt, such as the rating request, and only
  while `CloudStorage.isCloudAvailable()` answers `true`. An answer either way settles the question
  for good, and so does a copy the person brought back.
  [Saving copies](references/saving.md#the-question) shows it.
- **What "Delete all data" does to the copies.** `forgetData()`, called in the step that wipes the
  rows, turns the backup off and deletes the rows an undo holds, which are the person's data too. The copies in iCloud
  go with `deleteAll()`, and the confirmation says so. A copy that stays, from an iCloud that was
  off or a quit in the middle, is deleted at the next launch.
  [Deleting copies](references/deleting.md#delete-all-data) shows the steps.
- **What the privacy texts say.** The privacy policy and the App Store answers name the copy: it
  goes to the person's own iCloud, in a folder of the app that the Files app does not show; only the
  person's Apple account reads it, and byArcadia runs no server that sees it; it is off until they
  agree, and says what it leaves out; turning it off keeps the copies, and "Delete all data"
  deletes them; a copy stays in iCloud after the app is deleted, until the person deletes it in
  Settings, under their name, iCloud, Storage. The texts name iCloud beside each other use of the
  network, such as purchases and crash reports.
- **Which entitlement and container.** The config plugin sets `CloudDocuments` and the container
  `iCloud.<bundleIdentifier>`, so each variant with a bundle identifier of its own, such as `.dev`,
  keeps its own copies, and a development build never brings back a production copy. Its options
  are `iCloudContainerIdentifier` and `iCloudContainerEnvironment` (`Production` by default).
  `eas build` syncs the iCloud capability, and registers and assigns the container only when it
  signs in to Apple with a session, as a local run does: with an App Store Connect API key alone,
  create the container in the Apple Developer portal first. The copies live in the SDK's default
  scope, the hidden app data of the container: leave `CloudStorage`'s default scope as it is.

### What only a phone shows

Tests run on the fake of `./testing`. What follows shows only on an iPhone signed in to iCloud, with
iCloud Drive on, and is listed for the dev as not seen until someone looks:

- the copy reaches iCloud after `saved`, which means handed over, never uploaded;
- a reinstall, or a second iPhone, lists the copy, often only after a while: iCloud answers
  `isCloudAvailable()` with `false` right after a launch, and lists new files late;
- a deleted copy may stay listed for a while, and a second delete of it fails;
- iCloud signed out, iCloud Drive off for the app, or a full iCloud storage;
- the app's folder in Settings, under iCloud storage, and that deleting it there deletes the copies.

## Topic files

- [`references/saving.md`](references/saving.md): open it when the app creates the backup, saves
  copies, shows the switch or "Copy now", asks whether to keep a copy, or leaves rows out of a copy.
- [`references/restoring.md`](references/restoring.md): open it when the app lists the copies,
  brings one back, or offers "Undo" after it.
- [`references/deleting.md`](references/deleting.md): open it when the app turns the backup off,
  deletes the copies, or wires "Delete all data".
- [`references/testing.md`](references/testing.md): open it when the app tests code that imports the
  SDK or calls the backup.

<!-- README.md#errors -->

## Errors

The Package shows nothing. A result is no error: `off`, `unavailable`, `busy`, `empty`, `newer`,
`unreadable` and `changed` come back as values, and the app decides what to say.

- A call the app awaits rejects to it, with the data as it was: a save whose upload failed, a copy
  that did not download, SQLite that copied nothing. The app reports it and offers to try again.
- `deleteAll` rejects with `CopiesNotListedError` when the cloud did not say what it holds, so
  nobody knows whether a copy is there. Any other rejection of `deleteAll` or `deleteCopies` means
  a copy stays.
- `onError(cause, { operation })` reports what no caller awaits, with the shape of
  `error-reporting`'s `captureException`. Its operations are `save`, `prune`, `prepare`, `restored`,
  `finish` and `forgetUndo`, and a throw of the app's `onRestored` comes as `restored`. A throw from
  `onError` itself is rethrown on a later task and changes no result.

<!-- /README.md#errors -->

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/backup/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/backup@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. Run the app's type check and tests, then the app.
