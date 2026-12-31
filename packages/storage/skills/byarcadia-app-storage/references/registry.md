# The storage registry

Part of the `byarcadia-app-storage` skill. Read it to add an entry to the registry, or to read and write one.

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

An app that deletes all data gives each entry an owner too ([Delete all data](deletion.md#owners)).

## Reading and writing

| function                 | what it does                                                    |
| ------------------------ | --------------------------------------------------------------- |
| `getStored(name)`        | reads the entry, decoded with its schema, or its default        |
| `setStored(name, value)` | encodes the value with the schema, writes its JSON, or throws   |
| `removeStored(name)`     | removes the key, so the entry reads as its default              |
| `useStored(name)`        | returns `[value, setValue]` and re-renders when the key changes |

- Every value is stored as a JSON string. A write takes the schema's output type and encodes it with
  zod's `safeEncode`; a read decodes with `safeDecode`. A schema without a transform stores the value
  as it is, and a codec, such as a `lastBackup` entry that keeps a date, stores a `Date` as an ISO string and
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

## Testing

The Package ships no `./testing` entry: it reaches MMKV only through the instance the app passes in.
In the app's tests, pass `createMockMMKV()` from `react-native-mmkv`, or a fake that holds what the
Package uses: `getString`, `set`, `remove` and `addOnValueChangedListener`, and the three only a
deletion calls: `getAllKeys`, `byteSize` and `trim`.
