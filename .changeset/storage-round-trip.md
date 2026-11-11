---
"@byarcadia-app/storage": minor
---

**Breaking:** `setStored` and the setter of `useStored` take the entry schema's output type, encode the value with zod's `safeEncode`, and throw when the schema refuses it, with the zod error as the `cause`. The stored value stays as it was. A read decodes with `safeDecode`, and a missing, unparsable or undecodable value still reads as the entry's default. A `Date` round-trips through a zod codec, and a refinement the value fails or `NaN` against `z.number()` throws at the write instead of reading as the default on the next read. A schema without a transform keeps its written type. For a schema with a transform or a codec, a write takes the output in place of the input:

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
