---
"@byarcadia-app/storage": minor
---

**Breaking:** `StorageInstance` also holds `byteSize`, `getAllKeys` and `trim`, and the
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
