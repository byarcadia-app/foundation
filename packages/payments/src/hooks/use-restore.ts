import { useRef, useState } from "react";

import { usePaymentsInternals } from "#src/provider/internals.ts";
import { usePayments } from "#src/provider/use-payments.ts";

type UseRestoreOptions<Source extends string> = {
  /** Where the restore starts, such as `"settings"`; each event it tracks carries it. */
  source: NoInfer<Source>;
  onRestoreSuccess?: (() => void) | undefined;
  onRestoreFailed?: (() => void) | undefined;
};

type UseRestoreResult = {
  /** Resolves true when the entitlement comes back. A call while one runs gets that one's answer. */
  restore: () => Promise<boolean>;
  isRestoring: boolean;
};

/** One restore with its events and callbacks, and no guard against a second: the caller owns that. */
export const useRestoreAction = <Source extends string>({
  source,
  onRestoreSuccess,
  onRestoreFailed,
}: UseRestoreOptions<Source>): (() => Promise<boolean>) => {
  const { restorePurchases } = usePayments();
  const { onTrackEvent } = usePaymentsInternals();

  return async () => {
    onTrackEvent("restore_purchases", { source });

    const isRestored = await restorePurchases();

    if (isRestored) {
      onTrackEvent("restore_purchases_success", { source });
      onRestoreSuccess?.();
    } else {
      onTrackEvent("restore_failed", { source });
      onRestoreFailed?.();
    }

    return isRestored;
  };
};

/**
 * Restores purchases from any screen and reports the outcome: a store that finds nothing and a
 * store that fails both call `onRestoreFailed`. `source` is one of `Source`, the union the call names.
 */
export const useRestore = <Source extends string = never>(
  options: UseRestoreOptions<Source>,
): UseRestoreResult => {
  const restoreOnce = useRestoreAction(options);
  const [isRestoring, setIsRestoring] = useState(false);
  // A ref as well as state: two taps in one frame both run before `isRestoring` renders.
  const inFlight = useRef<Promise<boolean> | null>(null);

  const run = async () => {
    setIsRestoring(true);

    try {
      return await restoreOnce();
    } finally {
      inFlight.current = null;
      setIsRestoring(false);
    }
  };

  const restore = () => {
    inFlight.current ??= run();

    return inFlight.current;
  };

  return { restore, isRestoring };
};
