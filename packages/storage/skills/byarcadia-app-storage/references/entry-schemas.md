# Entry schemas

Part of the `byarcadia-app-storage` skill. Read it to write or change an entry's schema or key, or to move values the app stored before.

## Entry schemas

An entry's schema is the one check a stored value passes, at every read, as
[Reading and writing](registry.md#reading-and-writing) says. For the schema the app writes, that means:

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
