---
status: accepted
---

# Apps keep data in Drizzle on expo-sqlite and read it through TanStack Query

A Consumer App that keeps relational data keeps it in one SQLite file on the device, opened with expo-sqlite and queried with Drizzle ORM, and reads it into React through TanStack Query. The `database` Package carries the setup Grateful Me runs: the connection's pragmas, the migration gate, the QueryClient options and the test database. The app owns its schema, migrations, query functions, query keys and invalidations. No other engine or ORM was weighed: this is the stack Grateful Me runs, with lint rules for its two traps, an async transaction callback and Drizzle's `useLiveQuery`, and `error-reporting` strips the query parameters Drizzle puts in an error.

The data stays on the device. The stack has no sync, no backend and no CRDT, and data leaves the device only in a file the person exports or in a copy in their own iCloud.

## Considered options

- **Drizzle's `useLiveQuery`** for reads. Grateful Me's first version needed remounts and `useMemo` to keep it stable, and the app's `no-restricted-imports` config bans it.
- **A Package API over TanStack Query**, such as `useDbQuery` or a generic key factory with declared invalidations. tRPC removed such a layer from its TanStack integration in v11, as a source of confusion that lags each new TanStack feature. Grateful Me's keys also follow its tables rather than one shape: two of its five key factories have lists and details, and the invalidations that matter, a cascade in the schema or a pick a write drops, are knowledge of the domain a generic helper cannot hold.
- **TanStack Query owned by each app**, with no Package code. Every app would copy the QueryClient options and the AppState wiring, and an app that wires `onlineManager` to NetInfo for a network API would pause its SQLite reads while offline.

## Consequences

- The app opens the database once, with `openDatabaseSync`, in a function it hands to the Package, so a file that does not open reaches the migration gate rather than a throw as the app loads. The Package also takes a connection the app has opened, and then throws. It imports no expo-sqlite, whose own peer is all of `expo` (ADR 0007). `anti-slop` bans opening the database anywhere else.
- `database` declares `drizzle-orm` and `@tanstack/react-query` peers. It builds the QueryClient options, `networkMode: "always"` among them, and the app creates its `QueryClient` and renders `QueryClientProvider` itself.
- The Package renders no UI. The migration gate hands its error to the app's `onError` and draws the app's `renderError`; the app hides its splash screen in `onError`, since a gate that renders nothing on failure leaves the native splash up.
- `database` ships `wipeDatabase`, which empties the tables it finds in the file rather than a list the app keeps, so a new table is never left out. The app clears its `QueryClient` itself. A throw of the app's `reseed` reaches the caller, where ADR 0007 hands a callback's throw to `onError`: it rolls the wipe back.
- Its `./testing` entry runs the app's migrations on `node:sqlite`, dressed as the storage Drizzle's `durable-sqlite` driver expects. That shape is Drizzle's own, so the peer range admits one minor, `^0.45.0`, and a test in Foundation fails when the shape changes.
- drizzle-kit, the `.sql` import in Babel and Metro, and Drizzle Studio stay in the app's config, and the README shows them.
- The file a person exports and imports back belongs to `data-export`, and the copy in the person's iCloud to `backup` (ADR 0026), rather than to `database`.
