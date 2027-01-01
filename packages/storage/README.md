# @byarcadia-app/storage

Typed [MMKV](https://github.com/mrousavy/react-native-mmkv) storage for Expo apps. The app declares
its keys once, in one registry: each entry names its key string, the zod schema its value is parsed
with, and its default. `createStorage` turns the registry into a synchronous read and write and a
hook, typed by it, that share each entry's default, and into a deletion of all the person's data that
the next launch finishes after a quit.

## Install

```bash
pnpm add @byarcadia-app/storage react-native-mmkv zod
```

## Peers

| peer dependency     | version |
| ------------------- | ------- |
| `react`             | ^19.0.0 |
| `react-native-mmkv` | ^4.2.0  |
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

## Exports

| export                                                       | what it does                         | docs                                                                        |
| ------------------------------------------------------------ | ------------------------------------ | --------------------------------------------------------------------------- |
| `createStorage`                                              | Turns a registry into typed storage. | [The storage registry](skills/byarcadia-app-storage/references/registry.md) |
| `createDeletion`, on its result                              | Deletes all of the person's data.    | [Delete all data](skills/byarcadia-app-storage/references/deletion.md)      |
| `DeletionOptions`, `DeletionStep`, `StoredOwner`, `Deletion` | Type what it takes and returns.      | [Delete all data](skills/byarcadia-app-storage/references/deletion.md)      |

## Errors

The Package shows nothing and reports nothing. A deletion that fails rejects with the error the
app's `report` builds: the app reports it, tells the person that the deletion did not finish, and
lets them start it again, as `references/deletion.md` says.
`createDeletion` throws at once when its `markKey` is the key of an entry: the app's bug, to fix there. A write the schema refuses throws from `setStored`
and from the setter of `useStored`, and the app catches it where it writes. A stored value that
will not read gives the entry's default, never an error, as Reading and writing in
`references/registry.md` says. A schema that throws on its own, with an async refinement or a
transform that throws, still throws from the read.

## Testing

The Package ships no `./testing` entry: a test passes it an MMKV mock or a fake instance.
[Testing](skills/byarcadia-app-storage/references/registry.md#testing) says what it holds.

## Agent skill

The Package ships its Package skill for the Consumer App's coding agent,
`skills/byarcadia-app-storage/`, beside `CHANGELOG.md`. It covers the setup in an Expo Router app, the docs of each export,
the entry schemas, the deletion of all data, a rejected value that reads as its default, the values the app stored before, and
the migration between versions, for the version installed. Link it into the app's `.agents/skills/`
and `.claude/skills/` once:

```bash
pnpm dlx skills@1.10.0 sync -a claude-code -y
```

The link points into `node_modules`, so each later install of the Package brings its own skill.

## Source

The code comes from Grateful Me at
`7093192f`:
`parseJsonValue` in `src/utils/mmkv-store.ts`, the key registry in `src/config/store.ts`, and the
`useMMKVBoolean(key, store) ?? default` pattern in `src/shared-hooks/use-haptics.ts`,
`src/shared-hooks/use-glow.ts` and `src/modules/analytics/hooks/use-analytics-enabled.ts`. Grateful Me
keeps its own copy.

## License

MIT
