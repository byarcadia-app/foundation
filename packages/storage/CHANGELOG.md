# @byarcadia-app/storage

## 0.3.2

### Patch Changes

- b29b22b: The README and the Package skill agree with an app made from the Starter, so a sample pasted into one passes its lint and its folder test. The setup of payments wires RevenueCat in `src/infra/payments/`, the setup of error-reporting starts Sentry in `src/infra/error-reporting/init.ts`, and the samples read keys from `src/config/env.ts`. `@/localization` exports the instance as `i18n`. Deleting all data is one deletion, of `@byarcadia-app/storage`: the wipe of the database is a step of it, and it keeps the analytics switch. The database's error screen shows the app's own words.

  Nothing breaks, and an app changes nothing.

## 0.3.1

### Patch Changes

- 9ba4de8: The skills close what a new app met by hand. Nothing breaks.

  - `byarcadia-app-design`: a screen is done once it was seen where it is tightest, on the smallest iPhone, in the longest language and at the largest text size.
  - `byarcadia-app-stack-rules`: one line for each Package says when to install it, since a Package that is not installed brings no skill.
  - `byarcadia-app-app-setup` and `byarcadia-app-release` say when to set `EXPO_PUBLIC_APP_STORE_ID`, without which Settings shows no Rate and no Share, and `byarcadia-app-polish` takes the lowest iOS from `ios.deploymentTarget`.
  - `byarcadia-app-storage` lists what "Delete all data" forgets: files made for a share, files still being made, and iCloud copies that show up later.
  - The samples of `byarcadia-app-database`, `byarcadia-app-storage` and `byarcadia-app-ui` import the database through `@/db`, as the Layers ask, and the migration gate stands in `src/db/database-gate.tsx`.

## 0.3.0

### Minor Changes

- 465838f: **Breaking:** `StorageInstance` also holds `byteSize`, `getAllKeys` and `trim`, and the
  `react-native-mmkv` peer is `^4.2.0`, the first version with `byteSize`. An app that passes its MMKV
  instance or `createMockMMKV()` changes nothing else. A fake of the app's own gains the three:

  ```diff
    const fake: StorageInstance = {
      getString, set, remove, addOnValueChangedListener,
  +   byteSize: 0,
  +   getAllKeys: () => [...values.keys()],
  +   trim: () => {},
    };
  ```

  `createStorage` also returns `createDeletion`, which deletes all of the person's data and finishes at
  the next launch when the app closes half way. Each entry of the registry names its owner, and a new one
  does not compile without it. The app's steps run first, then the person's stored values and every key
  no entry has go, with their bytes. At launch, `deletion.isUnfinished()` says that one has to be finished with
  `deletion.run()`. A value of the app is never touched.

  ```ts
  export const deletion = createDeletion({
    markKey: "@my-app/deletion",
    owners: { nickname: "person", lastReviewAsk: "app" },
    stop: () => download.close(),
    resume: () => download.reopen(),
    steps: [{ name: "rows", run: () => wipeDatabase(db) }],
    report: (step) => new Error(`Delete all data failed at ${step}`),
  });
  ```

## 0.2.7

### Patch Changes

- 6c8e7d5: Vite+ 1.11.1 builds the published files. Their declarations hold the same types, with the imports in another order.

## 0.2.6

### Patch Changes

- f0a8188: Each export is documented in a Topic file of the Package skill, under
  `skills/byarcadia-app-storage/references/`. The README holds no export docs: it is the entry page, and
  its Exports table links each export to its Topic file.

## 0.2.5

### Patch Changes

- 7302417: The `byarcadia-app-storage` skill changes an entry's shape under its own key with a `z.codec` whose input is a union of the new shape and the old, so an old value moves at its first read. A new key and a copy stay for a rename and for values the app stored with MMKV's own setters.

## 0.2.4

### Patch Changes

- 1e4d86e: The npm page links to the repository's issues, where a bug or a change is reported. The release carries npm provenance: the registry shows the commit and the workflow run it was built from.

## 0.2.3

### Patch Changes

- c0a287c: The Package skill's description leads with its trigger. The skill's example of relational data names no journal.

## 0.2.2

### Patch Changes

- 2d9b932: The README's Agent skill section runs `pnpm dlx skills@1.10.0 sync -a claude-code -y`, the current `skills sync`, in place of `skills@1.7.4 experimental_sync`.

## 0.2.1

### Patch Changes

- 2a02e71: The README and the agent skill show their examples in the Layers of a Consumer App's `src/` (ADR 0012): the storage lives in `src/infra/storage/index.ts`. The skill keeps the layout an app already has and never moves its files. No API changes.

## 0.2.0

### Minor Changes

- 863a025: **Breaking:** `setStored` and the setter of `useStored` take the entry schema's output type, encode the value with zod's `safeEncode`, and throw when the schema refuses it, with the zod error as the `cause`. The stored value stays as it was. A read decodes with `safeDecode`, and a missing, unparsable or undecodable value still reads as the entry's default. A `Date` round-trips through a zod codec, and a refinement the value fails or `NaN` against `z.number()` throws at the write instead of reading as the default on the next read. A schema without a transform keeps its written type. For a schema with a transform or a codec, a write takes the output in place of the input:

  ```diff
  - setStored("lastBackup", backedUpAt.toISOString());
  + setStored("lastBackup", backedUpAt);
  ```

  A codec entry reads like this:

  ```ts
  lastBackup: {
    key: "@my-app/last-backup",
    schema: z.codec(z.iso.datetime(), z.date(), {
      decode: (iso) => new Date(iso),
      encode: (date) => date.toISOString(),
    }),
    default: new Date(0),
  },
  ```

## 0.1.1

### Patch Changes

- 064c2e1: The tarball ships an agent skill, `skills/byarcadia-app-storage/`, and `CHANGELOG.md`. The skill
  tells a Consumer App's coding agent how to set the Package up in an Expo Router app, what an entry's
  schema takes, why a value reads as its default, how to move values the app stored before, and how to
  migrate between versions. `pnpm dlx skills@1.7.4 experimental_sync` links it into the app's agent
  skills.

## 0.1.0

### Minor Changes

- cee1780: First release. `createStorage(instance, entries)` takes the app's MMKV instance and its key
  registry, where each entry names its key string, its zod schema and its default. It returns
  `getStored`, `setStored`, `removeStored` and the `useStored` hook, typed by the registry. A hook and
  a synchronous read share each entry's default, and a missing, truncated or rejected value reads as
  that default.
