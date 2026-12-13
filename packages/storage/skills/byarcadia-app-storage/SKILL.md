---
name: byarcadia-app-storage
description: "@byarcadia-app/storage: typed MMKV storage, one registry whose entries each hold a key, a zod schema and a default. Use when the app adds a setting, a switch or another small value it keeps on the device; when a stored value keeps reading as its default; when it changes an entry's schema or key; when it moves its own MMKV calls onto the Package; or when it bumps @byarcadia-app/storage to a version with breaking changes."
---

# @byarcadia-app/storage

This skill ships inside the Package, so it describes the version installed in
`node_modules/@byarcadia-app/storage`. Its README sections below are copied from that version's
README.

## When to reach for it

- The app keeps a setting or a small value on the device under a fixed key: a switch, the colour
  scheme, the time of a reminder.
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
   `?? default` the app's reads carried; [Entry schemas](#entry-schemas) says what its schema takes.
5. Move each value the app stored with MMKV's own setters, as
   [Values the app stored before](#values-the-app-stored-before) shows.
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
| `react-native-mmkv` | ^4.0.0  |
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

export const { getStored, setStored, removeStored, useStored } = createStorage(mmkv, {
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
});
```

Code outside React and a component read the same entry, and get the same default:

```ts
import * as Haptics from "expo-haptics";

export function selectionHaptic() {
  if (getStored("hapticsEnabled")) {
    void Haptics.selectionAsync();
  }
}
```

```tsx
export function HapticsSwitch() {
  const [isEnabled, setEnabled] = useStored("hapticsEnabled");

  return <Switch value={isEnabled} onValueChange={setEnabled} />;
}
```

<!-- /README.md#setup -->

<!-- README.md#createstorage -->

## createStorage

`createStorage(instance, entries)` returns a `Storage`, typed by the entries:

| parameter  | type                                 |                                                    |
| ---------- | ------------------------------------ | -------------------------------------------------- |
| `instance` | `StorageInstance`                    | the app's MMKV instance, from `createMMKV({ id })` |
| `entries`  | `Record<name, StorageEntry<schema>>` | the registry, by the name the app reads it under   |

Each `StorageEntry` holds:

| field     | type            |                                                              |
| --------- | --------------- | ------------------------------------------------------------ |
| `key`     | `string`        | the MMKV key the value lives under                           |
| `schema`  | a zod schema    | encodes a write and decodes a read; a write takes its output |
| `default` | its output type | what a read gives for an absent, malformed or rejected value |

Declare the entries inline in the call. TypeScript then checks each default against its schema and
keeps a literal default, such as `"system"`, as the literal. A key string is part of what people
have stored: renaming one leaves every value written under the old one behind.

<!-- /README.md#createstorage -->

## Entry schemas

An entry's schema is the one check a stored value passes, at every read, as
[Reading and writing](#reading-and-writing) says. For the schema the app writes, that means:

- A `Date` needs a codec, such as `z.codec(z.iso.datetime(), z.date(), { decode, encode })`: the
  write takes a `Date`, stores an ISO string, and the read gives a `Date` back.
- A write takes the schema's output type and is encoded with it. A value the type allows and the
  schema refuses, such as `-1` for `z.int().min(0)` or `NaN` for `z.number()`, throws at the write
  and leaves the stored value as it was.
- Keep refinements synchronous and transforms total. One that throws throws from `getStored`, and
  from the render of each component that calls `useStored`.

### Change an entry

What people have stored outlives each release of the app:

- A schema may widen, so it still accepts every value an earlier release wrote: an enum gains a
  value, an object gains an optional field.
- A schema that rejects what an earlier release wrote resets each such value to the default at its
  next read, with no error. To keep them, the entry keeps its key and its schema becomes a
  `z.codec`: the input is a union of the new shape and the old, `decode` turns an old value into
  the new shape, and `encode` writes the new shape. An old value moves at its first read, the next
  write stores the new shape, and the codec's test decodes each old shape as the Package reads it.
- Rename a key string only with a copy, as below.

```ts
// src/infra/storage/golden-hour.ts
const halves = z.object({ morning: z.boolean(), evening: z.boolean() });
const oneHalf = z.object({ isOn: z.boolean(), half: z.enum(["morning", "evening"]) });

export const goldenHourSchema = z.codec(z.union([halves, oneHalf]), halves, {
  decode: (stored) =>
    "half" in stored
      ? {
          morning: stored.isOn && stored.half === "morning",
          evening: stored.isOn && stored.half === "evening",
        }
      : stored,
  encode: (setting) => setting,
});
```

### Values the app stored before

The Package reads each value with `getString` and parses it as JSON. A value the app stored as JSON,
`mmkv.set(key, JSON.stringify(value))`, carries over under its key. One it stored with MMKV's own
setters is not JSON the Package reads: a plain string such as `"dark"` fails `JSON.parse` and reads
as the default, and a boolean or a number, as `useMMKVBoolean` writes, was never stored as a
string.

Give such an entry a new key string, and copy the old value once, at module scope, after
`createStorage` and before the first read:

```ts
// src/infra/storage/index.ts
const legacyHaptics = mmkv.getBoolean("hapticsEnabled");
if (legacyHaptics !== undefined) {
  setStored("hapticsEnabled", legacyHaptics);
  mmkv.remove("hapticsEnabled");
}
```

Here `"hapticsEnabled"` is the old key string, and the entry's key is a new one, such as
`@my-app/haptics-enabled`. The old key is gone after the first launch, so the copy runs once.

<!-- README.md#reading-and-writing -->

## Reading and writing

| function                 | what it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `getStored(name)`        | reads the entry, decoded with its schema, or its default        |
| `setStored(name, value)` | encodes the value with the schema, writes its JSON, or throws   |
| `removeStored(name)`     | removes the key, so the entry reads as its default              |
| `useStored(name)`        | returns `[value, setValue]` and re-renders when the key changes |

- Every value is stored as a JSON string. A write takes the schema's output type and encodes it with
  zod's `safeEncode`; a read decodes with `safeDecode`. A schema without a transform stores the value
  as it is, and a codec, such as the `lastBackup` entry above, stores a `Date` as an ISO string and
  reads a `Date` back.
- A write the schema refuses throws at the write, with the zod error as its `cause`, and leaves the
  stored value as it was. A refinement the value fails and `NaN` against `z.number()` both throw.
- A missing key, a truncated JSON write and a value the schema cannot decode all read as the
  entry's default, never as an error. A schema that throws on its own, with an async refinement or
  a transform that throws, still throws from the read.
- `useStored` and `getStored` parse the same string with the same entry, so a switch and the code
  outside React never disagree. The hook re-renders on `setStored`, `removeStored` and its own
  `setValue`. On iOS and Android it also re-renders on a call on the app's instance, such as
  `mmkv.clearAll()`.
- `useStored` returns the same object on every render while the stored string is unchanged, so an
  effect that depends on it runs once per change.

<!-- /README.md#reading-and-writing -->

## Turn errors into messages

The Package has no error type, and the app has nothing of its own to report: what goes wrong with
a stored value reads as the entry's default, as [Reading and writing](#reading-and-writing) says.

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
