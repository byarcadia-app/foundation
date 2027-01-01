# Delete all data

Part of the `byarcadia-app-storage` skill. Read it to delete all of the person's data, or to give a new entry its owner.

## Contents

- [createDeletion](#createdeletion)
- [Owners](#owners)
- [What runs, in order](#what-runs-in-order)
- [Steps](#steps)
- [What a deletion forgets](#what-a-deletion-forgets)
- [A quit](#a-quit)
- [A failure](#a-failure)
- [Start it and finish it](#start-it-and-finish-it)

## createDeletion

`createStorage` returns `createDeletion` beside `getStored`. It covers the whole deletion: the app's
own steps, such as rows and files, then the stored values. Export it from `src/infra/storage/index.ts`
beside `getStored`, and create the deletion once, at module scope:

```ts
// src/providers/deletion.ts
import { wipeDatabase } from "@byarcadia-app/database";

import { db, seed } from "@/db";
import { resetAnalytics } from "@/infra/analytics";
import { deletionFailure } from "@/infra/error-reporting";
import { deleteAllFiles } from "@/infra/files";
import { createDeletion } from "@/infra/storage";
import { download } from "@/modules/download";

export const deletion = createDeletion({
  markKey: "@my-app/deletion",
  owners: {
    analyticsEnabled: "app",
    hapticsEnabled: "app",
    colorScheme: "app",
    databaseSeeded: "app",
    reminder: "person",
    lastBackup: "person",
  },
  stop: () => download.close(),
  resume: () => {
    download.reopen();
  },
  steps: [
    { name: "files", run: deleteAllFiles },
    { name: "analytics", run: resetAnalytics },
    {
      name: "rows",
      run: () => {
        wipeDatabase(db, { reseed: seed.run });
      },
    },
  ],
  report: (step, cause) => deletionFailure(step, cause),
});
```

| option    | type                                      |                                                                   |
| --------- | ----------------------------------------- | ----------------------------------------------------------------- |
| `markKey` | `string`                                  | the key of the mark; an entry with the same key throws            |
| `owners`  | `Record<name, "person" \| "app">`         | whose each entry is                                               |
| `stop`    | `() => void \| Promise<void>`, optional   | ends the work that writes data                                    |
| `resume`  | `() => void`, optional                    | lets that work go on after a failure                              |
| `steps`   | `{ name, run }[]`                         | what the app deletes itself, in order; `run` may return a promise |
| `report`  | `(step: string, cause: unknown) => Error` | builds the error `run()` rejects with                             |

It returns a `Deletion`: `isUnfinished()`, whether the app closed during one, and `run()`, which
resolves once everything is gone. A second `run()` while one runs returns the same promise.

## Owners

- `"person"`: what the person made, chose or did. It goes with their data.
- `"app"`: what the app must not forget, such as the time of the last rating prompt or an offer shown
  only once, or a look the app keeps. The deletion never removes it, so it is never cleared and written back.

The flag of a first-launch seed, `databaseSeeded` in an app that has one, is the app's, and the step that deletes the rows writes the default ones
itself: a deletion that fails after that step then still leaves the app its default rows.

A new entry does not compile until `owners` names it. Every key of the instance that no entry has goes
too: one an earlier release wrote, one composed at run time, and one another library keeps there. A
key the app must keep is an entry with the owner `"app"`.

## What runs, in order

1. The mark is written under `markKey`.
2. `stop`.
3. Each step of `steps`.
4. The stored values of the person and every key no entry has.
5. Their bytes. MMKV appends to its file, and a removed value stays readable in it; the deletion writes
   over what the removed values left.
6. The mark is removed.

## Steps

- A step can run again after a quit or a failure, so it deletes what it finds and accepts that there is
  nothing left.
- A step that starts work without waiting for it reports no failure of it: return the promise.
- No write of the person's data may come after `stop`: await a download, a recording or a sync there.
- The names `"attempts"`, `"mark"`, `"stop"` and `"stored values"` reach `report` from the Package.

## What a deletion forgets

Rows, the app's own files and stored values are easy to remember. Go through these three too, and give
each one the app has its place:

| what stays behind                                                                                                             | where it goes                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A file made for a share**: a PDF, an image or an export left in `Paths.cache`, such as after a quit with the sheet open     | a step that deletes it. Write the app's own into one folder of the cache and delete that folder. `@byarcadia-app/data-export` makes a folder for each export, so delete each one whose name opens with `export-`, and the folders of other libraries that write there |
| **A file still being made**: an export, a render or a recording that ends after the steps and writes its file then            | `stop` cancels the work and awaits its end                                                                                                                                                                                                                            |
| **An iCloud copy that shows up later**: a file this iPhone had not seen yet, or one another device uploads after the deletion | a step that deletes the files in the iCloud container, and a check of each copy that arrives                                                                                                                                                                          |

For iCloud, one step stores the time of the deletion in an entry whose owner is `"app"`. Each time the
app lists or receives a copy, it deletes one made before that time and never shows it.

Done when each place the app writes to, found by a search for its writes, is in a step, in `stop` or in
`owners`, and each iCloud copy that arrives is checked against the time of the deletion.

## A quit

The mark stays on the device until everything is gone. After a quit at any point past it,
`isUnfinished()` is `true` at the next launch, and `run()` runs all of it again from the top.

The mark counts the attempts. A step that crashes the app would crash it at every launch, so a
deletion starts three times. At the launch after the third, `isUnfinished()` is still `true`, and
`run()` deletes nothing: it fails with the step `"attempts"`, as [A failure](#a-failure) says. The app
opens with what is left of the data, and the person can start the deletion again, with three attempts
again. Three quits by the person's own hand end the same way.

## A failure

When a step throws or rejects, the later steps do not run. The mark goes first, so the next launch does
not delete what the person writes from then on. `resume` follows, then `run()` rejects with the error
`report` builds.

- What the earlier steps deleted stays deleted. The app tells the person that the deletion did not
  finish, and lets them start it again.
- `report(step, cause)` gets the throw as it is, and its message may quote what the person wrote, such
  as a file's name. Build an error that names the step and leaves the message out.
- A `report` that throws is replaced by an error that names the step, and its throw is rethrown on a
  later task.
- `resume` also runs when `stop` failed or never ran, so it accepts work that still runs. A throw of
  its own is rethrown on a later task, which ends a release build.

## Start it and finish it

One component starts the deletion and finishes a cut one. It shows a cover alone while it runs, since
a mounted screen could write a value back:

```tsx
// src/providers/deletion-gate.tsx
import { reloadAppAsync } from "expo";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";

import { captureException } from "@/infra/error-reporting";

import { deletion } from "./deletion";
import { DeletionCover } from "./deletion-cover";
import { showDeletionFailed } from "./deletion-failed";

const StartDeletion = createContext<() => void>(() => {});

/** Deletes everything and restarts the app. Ask the person first. */
export const useStartDeletion = () => use(StartDeletion);

export function DeletionGate({ children }: { children: ReactNode }) {
  const [isRunning, setRunning] = useState(deletion.isUnfinished);
  const start = useCallback(() => {
    setRunning(true);
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    deletion.run().then(
      () => reloadAppAsync("Delete all data"),
      (cause: unknown) => {
        captureException(cause, { operation: "deleteAllData" });
        setRunning(false);
        showDeletionFailed();
      },
    );
  }, [isRunning]);

  return isRunning ? <DeletionCover /> : <StartDeletion value={start}>{children}</StartDeletion>;
}
```

- Restart the app after `run()` resolves: what it holds in memory, such as a query cache or a store,
  still has the data. The stopped work starts with it.
- Render the gate inside the app's migration gate, so a step that wipes the database finds its tables,
  and outside every screen.
