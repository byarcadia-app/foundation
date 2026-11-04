import { useRef, useState } from "react";

import { usePayments } from "#src/provider/use-payments.ts";

interface UseRestoreOptions<Source extends string> {
  /** Where the restore starts, such as `"settings"`; each event it tracks carries it. */
  source: NoInfer<Source>;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
}

interface UseRestoreResult {
  /** Resolves true when the entitlement comes back. A call while one runs gets that one's answer. */
  restore: () => Promise<boolean>;
  isRestoring: boolean;
}

/**
 * Restores purchases from any screen and reports the outcome: a store that finds nothing and a
 * store that fails both call `onRestoreFailed`. `source` is one of `Source`, the union the call names.
 */
export const useRestore = <Source extends string = never>({
  source,
  onRestoreSuccess,
  onRestoreFailed,
}: UseRestoreOptions<Source>): UseRestoreResult => {
  const { restorePurchases, onTrackEvent } = usePayments();
  const [isRestoring, setIsRestoring] = useState(false);
  // A ref as well as state: two taps in one frame both run before `isRestoring` renders.
  const inFlight = useRef<Promise<boolean> | null>(null);

  const run = async () => {
    onTrackEvent?.("restore_purchases", { source });
    setIsRestoring(true);

    try {
      const isRestored = await restorePurchases();

      if (isRestored) {
        onTrackEvent?.("restore_purchases_success", { source });
        onRestoreSuccess?.();
      } else {
        onTrackEvent?.("restore_failed", { source });
        onRestoreFailed?.();
      }

      return isRestored;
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
