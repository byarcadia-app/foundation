# @byarcadia-app/storage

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
