import { type Context, createContext, use } from "react";
import type { PurchasesPackage } from "react-native-purchases";

import type { PaymentsError } from "#src/errors/errors.ts";
import type { PaymentsEvent } from "#src/events/events.ts";
import type { PurchaseOutcome, RestoreOutcome } from "#src/purchase-flow/use-purchase-flow.ts";

import type { PaymentsPurchases } from "./config.ts";

/** What the provider hands the hooks of this Package and no one else. */
export type PaymentsInternals = {
  /** Tracks an event; a throw from the app's `onTrackEvent` reaches `onError` as `"trackEvent"`. */
  onTrackEvent: (...event: PaymentsEvent<string>) => void;
  onError: (error: PaymentsError) => void;
  /** The instance the app handed `PaymentsProvider`. */
  purchases: PaymentsPurchases;
  offerings: { default: string; rescue: string };
  /** The one purchase or restore that runs under this provider, if any. */
  pending: PendingAction | null;
  /**
   * Runs `action` unless a purchase or restore already runs under this provider, from any screen:
   * then it resolves `"busy"` and `action` never starts. `pending` is set while it runs.
   */
  runExclusive: <Outcome>(
    kind: PendingAction,
    action: () => Promise<Outcome>,
  ) => Promise<Outcome | "busy">;
  /** One store purchase, its customer info applied; a failure has reached `onError`. */
  purchase: (pack: PurchasesPackage) => Promise<Exclude<PurchaseOutcome, "busy">>;
  /** One store restore, its customer info applied; a failure has reached `onError`. */
  restore: () => Promise<Exclude<RestoreOutcome, "busy">>;
};

export type PendingAction = "purchase" | "restore";

export const PaymentsInternalsContext: Context<PaymentsInternals | null> =
  createContext<PaymentsInternals | null>(null);

/** The hooks of this Package that need the provider's internals. */
export type PaymentsHook = "useOfferings" | "usePurchaseFlow" | "usePaywall";

/** `hook` is the hook the app called, so the error names the call the app got wrong. */
export const usePaymentsInternals = (hook: PaymentsHook): PaymentsInternals => {
  const internals = use(PaymentsInternalsContext);

  if (!internals) {
    throw new Error(`${hook} must be used within a PaymentsProvider`);
  }

  return internals;
};
