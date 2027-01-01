# Reads and invalidation

Part of the `byarcadia-app-database` skill. Read it to create the `QueryClient`, or to read and invalidate rows.

## Contents

- [Reads](#reads)
  - [Invalidation](#invalidation)

## Reads

The app reads its rows into React through TanStack Query ([ADR 0010](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0010-apps-keep-data-in-drizzle-and-read-it-through-tanstack-query.md)). It creates its `QueryClient`
once, at module scope, from `queryClientOptions`:

```ts
// src/infra/query-client/index.ts
import { queryClientOptions } from "@byarcadia-app/database";
import { QueryClient } from "@tanstack/react-query";

/** Module scope: a client made inside a component drops the whole cache on every remount. */
export const queryClient = new QueryClient(queryClientOptions);
```

It renders `QueryClientProvider` itself, with `useAppStateFocus()` in the same component. The
Package has no provider component:

```tsx
// src/providers/query-provider.tsx
import { useAppStateFocus } from "@byarcadia-app/database";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { queryClient } from "@/infra/query-client";

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppStateFocus();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
```

Code outside React imports `queryClient`; a hook inside the tree calls
`useQueryClient()`.

`queryClientOptions` sets:

- `retry: false` on queries: a local read that fails fails again the same way. A screen reads
  `isError` and renders something; a mutation that can fail where the person sees it takes an
  `onError`.
- `staleTime: 0` on queries: a screen that mounts reads its rows again, and so does every mounted
  query when the app returns to the foreground.
- `networkMode: "always"` on queries and mutations, so reads and writes run offline.

`useAppStateFocus()` sets TanStack Query's `focusManager` from React Native's `AppState`: focused
while the state is `active`, unfocused in any other state. It removes its listener on unmount. Mount
it once.

### Invalidation

The app keeps a key factory per table, with `all` for everything in the table and `lists()` and
`detail(id)` under it. A list filtered by a parameter extends `lists()`, so it is invalidated with
it:

```ts
// src/db/hooks/query-keys.ts
export const itemKeys = {
  all: ["items"] as const,
  lists: () => [...itemKeys.all, "list"] as const,
  list: (listId: number) => [...itemKeys.lists(), listId] as const,
  detail: (id: number) => [...itemKeys.all, "detail", id] as const,
};
```

A write invalidates what it changed:

- A create invalidates the table's lists, `lists()`.
- An update invalidates the lists and the row's detail, `lists()` and `detail(id)`.
- A delete invalidates everything for the table, `all`.
- A write that reaches another table names that table too. A delete that cascades invalidates the
  child table. A key over an aggregate, such as a count or a `MAX`, is neither a list nor a
  detail, so every write that moves it names it.

A write goes through `useWrite(write, keys)`: it runs `write` with the variables of `mutate`, and
once it has landed it makes every read under each of `keys` again. The Starter holds it in
`src/db/hooks/use-write.ts`, and the Package has none. Its `onSuccess` starts the invalidation with
`void` and does not return it: a returned `invalidateQueries` keeps `isPending` true until every
matching query has refetched.

```ts
// src/db/hooks/use-delete-list.ts
import { db } from "../client";
import { deleteList } from "../queries/lists";
import { itemKeys, listKeys } from "./query-keys";
import { useWrite } from "./use-write";

export function useDeleteList() {
  // The schema's `onDelete: "cascade"` deleted the list's items, so both tables are named.
  return useWrite((id: number) => deleteList(db, id), [listKeys.all, itemKeys.all]);
}
```

An app without `useWrite` writes the mutation itself, with the same `onSuccess`. Return the
invalidation only when the caller waits for the refetched rows, such as one that awaits
`mutateAsync` and then reads them.

```ts
// src/db/hooks/use-delete-list.ts
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { db } from "../client";
import { deleteList } from "../queries/lists";
import { itemKeys, listKeys } from "./query-keys";

export function useDeleteList() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      deleteList(db, id);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: listKeys.all });
      // The schema's `onDelete: "cascade"` deleted the list's items.
      void queryClient.invalidateQueries({ queryKey: itemKeys.all });
    },
  });
}
```
