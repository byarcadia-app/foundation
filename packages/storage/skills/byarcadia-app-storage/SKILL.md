---
name: byarcadia-app-storage
description: "@byarcadia-app/storage: typed MMKV storage, one registry whose entries each hold a key, a zod schema and a default. Use when the app adds a setting, a switch or another small value it keeps on the device; when a stored value keeps reading as its default; when it changes an entry's schema or key; when it moves its own MMKV calls onto the Package; when it deletes all of the person's data; or when it bumps @byarcadia-app/storage to a version with breaking changes."
---

# @byarcadia-app/storage

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/storage`. Its Install, Peers, Setup and Errors sections are copied
from that version's README.

## When to reach for it

- The app keeps a setting or a small value on the device under a fixed key: a switch, the colour
  scheme, the time of a reminder.
- The app deletes all of the person's data, stored values, rows and files alike.
- Code outside React and a component read the same value, and must agree on its default.

Call `react-native-mmkv` directly for a key the app composes at run time, such as one per id: an
entry's key is one fixed string. Relational data, such as a list of posts, belongs in the app's
database, not in MMKV.

## Set it up in an Expo Router app

Take these steps in order; the Setup section below holds the code they put in the app.

The paths below follow the layered `src/` of
[ADR 0012](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0012-consumer-apps-lay-out-src-in-layers.md).
An app with a layout of its own keeps it: put each file where the app keeps that kind of file, and
never move one the app has.

1. Read the app first:
   - `package.json`, for `@byarcadia-app/storage`, `react-native-mmkv` and `zod`;
   - each `createMMKV` call, and the `id` it passes;
   - each MMKV read and write, the key strings they use, and the `?? default` each read carries.
2. Install with pnpm, as the Install section below shows. `react-native-mmkv` is a native module, so
   the development build needs a rebuild before it runs.
3. Keep one MMKV instance, in `src/infra/storage/index.ts`, and call `createStorage` with it there. An
   app that has an instance keeps its `id`: MMKV keeps each `id`'s values apart, and a new `id`
   starts empty.
4. Declare each stored value as an entry, inline in the `createStorage` call. Its default is the
   `?? default` the app's reads carried; [Entry schemas](references/entry-schemas.md#entry-schemas) says what its schema takes.
5. Move each value the app stored with MMKV's own setters, as
   [Values the app stored before](references/entry-schemas.md#values-the-app-stored-before) shows.
6. Replace each MMKV read and write with `getStored`, `setStored`, `removeStored` or `useStored`.
7. Run the app's type check, then the app: a value a switch writes reads back after a reload.

<!-- README.md#install -->

## Install

```bash
pnpm add @byarcadia-app/storage react-native-mmkv zod
```

<!-- /README.md#install -->

<!-- README.md#peers -->

## Peers

| peer dependency     | version |
| ------------------- | ------- |
| `react`             | ^19.0.0 |
| `react-native-mmkv` | ^4.2.0  |
| `zod`               | ^4.0.0  |

<!-- /README.md#peers -->

<!-- README.md#setup -->

## Setup

The app installs MMKV and zod, creates its MMKV instance, and passes it to the Package with its
registry. The Package never creates an instance, so no read reaches MMKV's default instance by
mistake.

```ts
// src/infra/storage/index.ts
import { createStorage } from "@byarcadia-app/storage";
import { createMMKV } from "react-native-mmkv";
import { z } from "zod";

export const mmkv = createMMKV({ id: "my-app-storage" });

export const { getStored, setStored, removeStored, useStored, createDeletion } = createStorage(
  mmkv,
  {
    hapticsEnabled: { key: "@my-app/haptics-enabled", schema: z.boolean(), default: true },
    colorScheme: {
      key: "@my-app/color-scheme",
      schema: z.enum(["light", "dark", "system"]),
      default: "system",
    },
    reminder: {
      key: "@my-app/reminder",
      schema: z.object({ hour: z.int().min(0).max(23), weekdays: z.array(z.int()) }).nullable(),
      default: null,
    },
    // A codec stores a Date as an ISO string and reads it back as a Date.
    lastBackup: {
      key: "@my-app/last-backup",
      schema: z.codec(z.iso.datetime(), z.date(), {
        decode: (iso) => new Date(iso),
        encode: (date) => date.toISOString(),
      }),
      default: new Date(0),
    },
  },
);
```

Code outside React and a component read the same entry, and get the same default:

```ts
// src/infra/haptics/index.ts
import { createHaptics } from "@byarcadia-app/ui";
import * as Haptics from "expo-haptics";

import { captureException } from "@/infra/error-reporting";
import { getStored } from "@/infra/storage";

export const haptics = createHaptics({
  haptics: Haptics,
  isEnabled: () => getStored("hapticsEnabled"),
  onError: captureException,
});
```

```tsx
export function HapticsSwitch() {
  const [isEnabled, setEnabled] = useStored("hapticsEnabled");

  return <Switch value={isEnabled} onValueChange={setEnabled} />;
}
```

<!-- /README.md#setup -->

## Topic files

- [`references/registry.md`](references/registry.md): open it when the app adds an entry, reads or writes one, or tests code that does.
- [`references/entry-schemas.md`](references/entry-schemas.md): open it when the app changes an entry's schema or key, or moves its own MMKV calls onto the Package.
- [`references/deletion.md`](references/deletion.md): open it when the app deletes all of the person's data, or when a new entry needs its owner.

<!-- README.md#errors -->

## Errors

The Package shows nothing and reports nothing. A deletion that fails rejects with the error the
app's `report` builds: the app reports it, tells the person that the deletion did not finish, and
lets them start it again, as `references/deletion.md` says.
`createDeletion` throws at once when its `markKey` is the key of an entry: the app's bug, to fix there. A write the schema refuses throws from `setStored`
and from the setter of `useStored`, and the app catches it where it writes. A stored value that
will not read gives the entry's default, never an error, as Reading and writing in
`references/registry.md` says. A schema that throws on its own, with an async refinement or a
transform that throws, still throws from the read.

<!-- /README.md#errors -->

## Turn errors into messages

The Package has no error type, and the app has nothing of its own to report: what goes wrong with
a stored value reads as the entry's default, as [Reading and writing](references/registry.md#reading-and-writing) says.

- A setting that resets itself points at the entry's schema or its key string. Read the raw string
  with `mmkv.getString(key)` in development, and parse it with the schema.
- A write the schema refuses throws, so a value the person typed, such as an hour, needs the
  schema's `safeParse` before `setStored`. Show the app's own message, from its i18n strings, for a
  value it rejects; the throw is the app's bug, not a message.

## Migrate between versions

The changelog is the migration guide, and it ships in the Package:
`node_modules/@byarcadia-app/storage/CHANGELOG.md`.

1. Note the version the app has, from its `package.json` and lockfile.
2. Install the target version: `pnpm add @byarcadia-app/storage@<version>`. While the Package is
   0.x, each minor may break, and a caret range stays within one minor.
3. Read every changelog entry above the version the app had. Each one that opens with
   **Breaking:** shows its change as a diff, before and after: apply each one to the app.
4. An export marked `@deprecated` names its replacement in its doc comment, and goes away in a
   later minor. Replace each use; `typescript/no-deprecated` in the app's lint lists them.
5. The key strings, schemas and defaults are the app's, so a version of the Package changes none of
   them.
6. Run the app's type check and tests, then the app.

The README holds no export docs: what a link or a note places there, under an export's name, is in
the Topic file above that covers it.
