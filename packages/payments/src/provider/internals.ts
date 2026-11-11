import { type Context, createContext, use } from "react";

import type { PaymentsError, PaymentsOperation } from "#src/errors.ts";
import type { PaymentsEvent } from "#src/types.ts";

/** What the provider hands the hooks of this Package and no one else. */
export type PaymentsInternals = {
  /** Tracks an event; a throw from the app's `onTrackEvent` reaches `onError` as `"trackEvent"`. */
  onTrackEvent: (...event: PaymentsEvent<string>) => void;
  onError: (error: PaymentsError) => void;
  /** Calls a callback of the app once the Package has settled its own result; a throw reaches `onError` under `operation`. */
  callApp: (operation: PaymentsOperation, call: () => void) => void;
  offerings: { default: string; rescue: string };
};

export const PaymentsInternalsContext: Context<PaymentsInternals | null> =
  createContext<PaymentsInternals | null>(null);

/** The hooks of this Package that need the provider's internals. */
export type PaymentsHook = "useOfferings" | "useRestore" | "usePaywall";

/** `hook` is the hook the app called, so the error names the call the app got wrong. */
export const usePaymentsInternals = (hook: PaymentsHook): PaymentsInternals => {
  const internals = use(PaymentsInternalsContext);

  if (!internals) {
    throw new Error(`${hook} must be used within a PaymentsProvider`);
  }

  return internals;
};
