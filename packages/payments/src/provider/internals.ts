import { type Context, createContext, use } from "react";

import type { PaymentsError } from "#src/errors.ts";
import type { PaymentsEvent } from "#src/types.ts";

/** What the provider hands the hooks of this Package and no one else. */
export interface PaymentsInternals {
  onTrackEvent: (...event: PaymentsEvent<string>) => void;
  onError: (error: PaymentsError) => void;
  offerings: { default: string; rescue: string };
}

export const PaymentsInternalsContext: Context<PaymentsInternals | null> =
  createContext<PaymentsInternals | null>(null);

export const usePaymentsInternals = (): PaymentsInternals => {
  const internals = use(PaymentsInternalsContext);

  if (!internals) {
    throw new Error("usePayments must be used within a PaymentsProvider");
  }

  return internals;
};
