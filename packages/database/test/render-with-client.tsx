import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import { createQueryClientOptions } from "#src/index.ts";

/** Renders a hook under a fresh client built from the Package's options, as the app builds its own. */
export function renderWithClient<Result>(hook: () => Result) {
  const client = new QueryClient(createQueryClientOptions());
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return renderHook(hook, { wrapper });
}
