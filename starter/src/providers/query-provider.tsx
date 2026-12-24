import { useAppStateFocus } from "@byarcadia-app/database";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { queryClient } from "@/infra/query-client";

export function QueryProvider({ children }: { children: ReactNode }) {
  useAppStateFocus();

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
