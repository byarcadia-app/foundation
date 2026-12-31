import { type RefObject, useCallback, useMemo, useRef } from "react";
import type { CustomerInfo } from "react-native-purchases";

import type { PaymentsOperation } from "#src/errors/errors.ts";

import type { PaymentsConfig } from "./config.ts";
import { isApproved, type PendingPurchase, renewsWithoutApproval } from "./pending-purchase.ts";

/** What the wait reads of the provider's latest props. */
type LatestProps = {
  entitlementName: string;
  pendingPurchaseStorage: PaymentsConfig["pendingPurchaseStorage"];
  callbacks: Pick<NonNullable<PaymentsConfig["callbacks"]>, "onPurchaseApproved"> | undefined;
};

type PendingPurchaseWait = {
  /** Waits for the approval of `purchase`, in place of any other. */
  start: (purchase: PendingPurchase) => void;
  /** Ends the wait with no notice when `answers` takes its product: the person has their answer. */
  endFor: (answers: (productIdentifier: string) => boolean) => void;
  /**
   * Ends the wait and calls `onPurchaseApproved` once `info` brings the approval. Ends it with no
   * notice when `info` says that a renewal would pass for one.
   */
  settle: (info: CustomerInfo) => void;
};

/**
 * The one purchase that waits for approval, in memory and in the app's `pendingPurchaseStorage`. A
 * throw from that storage reaches `onError` as `"purchaseApproved"`, and the wait goes on in memory.
 */
export const usePendingPurchase = (
  latest: RefObject<LatestProps>,
  callApp: (operation: PaymentsOperation, call: () => void) => void,
): PendingPurchaseWait => {
  // Undefined until the app's storage was read.
  const held = useRef<PendingPurchase | null | undefined>(undefined);

  const read = useCallback((): PendingPurchase | null => {
    if (held.current === undefined) {
      held.current = null;
      callApp("purchaseApproved", () => {
        held.current = latest.current.pendingPurchaseStorage?.read() ?? null;
      });
    }

    return held.current;
  }, [latest, callApp]);

  const write = useCallback(
    (purchase: PendingPurchase | null) => {
      held.current = purchase;
      callApp("purchaseApproved", () => {
        latest.current.pendingPurchaseStorage?.write(purchase);
      });
    },
    [latest, callApp],
  );

  const endFor = useCallback<PendingPurchaseWait["endFor"]>(
    (answers) => {
      const purchase = read();

      if (purchase !== null && answers(purchase.productIdentifier)) {
        write(null);
      }
    },
    [read, write],
  );

  const settle = useCallback<PendingPurchaseWait["settle"]>(
    (info) => {
      const purchase = read();

      if (purchase === null) {
        return;
      }

      if (renewsWithoutApproval(info, purchase)) {
        write(null);
        return;
      }

      const isEntitled = info.entitlements.active[latest.current.entitlementName] !== undefined;

      if (!isEntitled || !isApproved(info, purchase)) {
        return;
      }

      // The wait ends first, so a throw from the app's callback never repeats the notice.
      write(null);
      callApp("purchaseApproved", () => {
        latest.current.callbacks?.onPurchaseApproved?.();
      });
    },
    [latest, callApp, read, write],
  );

  return useMemo(() => ({ start: write, endFor, settle }), [write, endFor, settle]);
};
