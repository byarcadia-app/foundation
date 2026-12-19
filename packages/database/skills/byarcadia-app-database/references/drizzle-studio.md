# Drizzle Studio

Part of the `byarcadia-app-database` skill. Read it to open Drizzle Studio on the device's database.

## Drizzle Studio

Drizzle Studio shows the database on the device in a browser, through Expo's dev tools plugin
`expo-drizzle-studio-plugin`. The app installs it and mounts its bridge in development:

```bash
pnpm expo install expo-drizzle-studio-plugin
```

```tsx
// src/db/drizzle-studio.tsx
import { useDrizzleStudio } from "expo-drizzle-studio-plugin";

import { sqlite } from "./client";

/** A component, so the hook mounts behind `__DEV__` without breaking the rules of hooks. */
export function DrizzleStudio() {
  useDrizzleStudio(sqlite);

  return null;
}
```

```tsx
// src/app/_layout.tsx
export default function RootLayout() {
  return (
    <>
      {__DEV__ && <DrizzleStudio />}
      <MigrationGate db={db} migrations={migrations} onError={onError} renderError={renderError}>
        <QueryProvider>
          <Stack />
        </QueryProvider>
      </MigrationGate>
    </>
  );
}
```

- The bridge takes the connection, `sqlite` from the app's client, not the Drizzle database.
- It sits outside the gate, so it mounts after a failed migration too.
- `__DEV__` is `false` in a release build, so the bridge never mounts there.
- `shift + m` in the terminal that runs `pnpm expo start` lists the dev tools plugins, Drizzle Studio
  among them.
