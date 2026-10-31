# @byarcadia-app/storage

## 0.1.0

### Minor Changes

- cee1780: First release. `createStorage(instance, entries)` takes the app's MMKV instance and its key
  registry, where each entry names its key string, its zod schema and its default. It returns
  `getStored`, `setStored`, `removeStored` and the `useStored` hook, typed by the registry. A hook and
  a synchronous read share each entry's default, and a missing, truncated or rejected value reads as
  that default.
