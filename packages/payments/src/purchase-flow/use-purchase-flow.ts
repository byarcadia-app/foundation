import type { PurchasesPackage } from "react-native-purchases";

import type { PaymentsEventMap } from "#src/events/events.ts";
import { type PendingAction, usePaymentsInternals } from "#src/provider/internals.ts";

/**
 * How a purchase ends: `"pending"` when the store waits for approval, such as Ask to Buy, and
 * `"busy"` when another purchase or restore already runs, so nothing started.
 */
export type PurchaseOutcome = "purchased" | "pending" | "cancelled" | "failed" | "busy";

/** How a restore ends: `"nothingFound"` is a store that answered without the entitlement. */
export type RestoreOutcome = "restored" | "nothingFound" | "failed" | "busy";

/** A plan of the default offering, or of the rescue offering: `"rescue"` is its annual plan. */
type Plan = "monthly" | "annual" | "lifetime" | "rescue" | "rescue_lifetime";

type PurchaseFlow = {
  /** Buys `pack`; `plan` feeds the purchase events. Never rejects. */
  purchase: (pack: PurchasesPackage, plan: Plan) => Promise<PurchaseOutcome>;
  /** Restores purchases; the hook's `source` feeds the restore events. Never rejects. */
  restore: () => Promise<RestoreOutcome>;
  /** The action that runs under the provider, from any screen. */
  pending: PendingAction | null;
};

const purchaseParams = (plan: Plan): PaymentsEventMap["paywall_purchase_package"] =>
  plan === "rescue" || plan === "rescue_lifetime"
    ? { type: plan, is_rescue_offer: true }
    : { type: plan, is_rescue_offer: false };

/**
 * The one way to purchase or restore: each action resolves a named outcome and never rejects. A call
 * while another runs under the provider resolves `"busy"`. `source` is one of the app's `Source`
 * union and goes on each restore event.
 */
export const usePurchaseFlow = <Source extends string = never>(
  source: NoInfer<Source>,
): PurchaseFlow => {
  const { onTrackEvent, pending, runExclusive, purchase, restore } =
    usePaymentsInternals("usePurchaseFlow");

  return {
    purchase: (pack, plan) =>
      runExclusive("purchase", async () => {
        const params = purchaseParams(plan);
        onTrackEvent("paywall_purchase_package", params);

        const outcome = await purchase(pack);

        if (outcome === "purchased") {
          onTrackEvent("paywall_purchase_success", params);
        } else if (outcome === "pending") {
          onTrackEvent("paywall_purchase_pending", params);
        } else if (outcome === "cancelled") {
          onTrackEvent("paywall_purchase_cancelled", params);
        } else {
          onTrackEvent("paywall_purchase_failed", params);
        }

        return outcome;
      }),
    restore: () =>
      runExclusive("restore", async () => {
        onTrackEvent("restore_purchases", { source });

        const outcome = await restore();

        onTrackEvent(outcome === "restored" ? "restore_purchases_success" : "restore_failed", {
          source,
        });

        return outcome;
      }),
    pending,
  };
};
