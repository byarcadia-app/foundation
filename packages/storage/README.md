# @byarcadia-app/storage

Typed [MMKV](https://github.com/mrousavy/react-native-mmkv) storage for Expo apps. The app declares
its keys once, in one registry: each entry names its key string, the zod schema its value is parsed
with, and its default. `createStorage` turns the registry into a synchronous read and write and a
hook, typed by it, that share each entry's default.

## Install

```bash
pnpm add @byarcadia-app/storage react-native-mmkv zod
```

## Peers

| peer dependency     | version |
| ------------------- | ------- |
| `react`             | ^19.0.0 |
| `react-native-mmkv` | ^4.0.0  |
| `zod`               | ^4.0.0  |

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

## Errors

The Package shows nothing and reports nothing. A write the schema refuses throws from `setStored`
and from the setter of `useStored`, and the app catches it where it writes. A missing key, a
truncated JSON write and a value the schema cannot decode all read as the entry's default, never as
an error. A schema that throws on its own, with an async refinement or a transform that throws,
still throws from the read (see [Reading and writing](#reading-and-writing)).

## Testing

The Package ships no `./testing` entry: it reaches MMKV only through the instance the app passes in.
In the app's tests, pass `createMockMMKV()` from `react-native-mmkv`, or a fake that holds the four
calls the Package makes: `getString`, `set`, `remove` and `addOnValueChangedListener`.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-storage/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app,
the entry schemas, a rejected value that reads as its default, the values the app stored before, and
the migration between versions, for the version installed. Link it into the app's `.agents/skills/`
and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
[`7093192f`](https://github.com/byarcadia-app/grateful-me-app-v2/commit/7093192f12926283e78363b0402012cf8720e13a):
`parseJsonValue` in `src/utils/mmkv-store.ts`, the key registry in `src/config/store.ts`, and the
`useMMKVBoolean(key, store) ?? default` pattern in `src/shared-hooks/use-haptics.ts`,
`src/shared-hooks/use-glow.ts` and `src/modules/analytics/hooks/use-analytics-enabled.ts`. Grateful Me
keeps its own copy.

## License

MIT
