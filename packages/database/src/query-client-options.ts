import type { QueryClientConfig } from "@tanstack/react-query";

/**
 * Options for the app's own `QueryClient` over a local database. A local read that fails fails again,
 * so its error shows at once. A read costs little, so a cached one is stale at once: a mount and the
 * app's return to the foreground read the rows again.
 */
export function createQueryClientOptions(): QueryClientConfig {
  return {
    defaultOptions: {
      queries: {
        staleTime: 0,
        retry: false,
        // SQLite needs no network: an `onlineManager` wired for a network API must not pause it.
        networkMode: "always",
      },
      mutations: {
        networkMode: "always",
      },
    },
  };
}
