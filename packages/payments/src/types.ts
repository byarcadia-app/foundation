import type { CustomerInfo } from "react-native-purchases";

import type { PaymentsOperation } from "./errors.ts";

/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
export type PaymentsEventParams = Record<string, string | number | boolean>;

type PlanType = "monthly" | "annual";

/** A paywall purchase: the main paywall names the plan, the rescue paywall's plan is `"rescue"`. */
type PaywallPurchase =
  | { type: PlanType; is_rescue_offer: false }
  | { type: "rescue"; is_rescue_offer: true };

/** Where a restore starts: `"paywall"`, `"rescue_paywall"`, or a source of the app's own union. */
type RestoreParams<Source extends string> = { source: "paywall" | "rescue_paywall" | Source };

/** A paywall screen: the main one or the rescue one. */
type PaywallScreen = { is_rescue_offer: boolean };

/** How a purchase ends: `"busy"` when another purchase or restore already runs, so nothing started. */
export type PurchaseOutcome = "purchased" | "cancelled" | "failed" | "busy";

/** How a restore ends: `"nothingFound"` is a store that answered without the entitlement. */
export type RestoreOutcome = "restored" | "nothingFound" | "failed" | "busy";

/**
 * Each event this Package tracks, by name, with its params. `Source` is the union of sources the app
 * gives `usePurchaseFlow`; the paywalls add `"paywall"` and `"rescue_paywall"`.
 */
export type PaymentsEventMap<Source extends string = never> = {
  paywall_subscription_type_changed: { type: PlanType };
  paywall_purchase_package: PaywallPurchase;
  paywall_purchase_success: PaywallPurchase;
  paywall_purchase_cancelled: PaywallPurchase;
  paywall_purchase_failed: PaywallPurchase;
  paywall_close_button_pressed: PaywallScreen;
  paywall_terms_pressed: PaywallScreen;
  paywall_privacy_pressed: PaywallScreen;
  restore_purchases: RestoreParams<Source>;
  restore_purchases_success: RestoreParams<Source>;
  restore_failed: RestoreParams<Source>;
};

/**
 * One tracked event as `onTrackEvent` receives it. A handler that takes `(name, params)` sees
 * `params` narrow with `name`.
 */
export type PaymentsEvent<Source extends string = never> = {
  [Name in keyof PaymentsEventMap]: [name: Name, params: PaymentsEventMap<Source>[Name]];
}[keyof PaymentsEventMap];

/**
 * Props of `PaymentsProvider`. `Source` is the union of sources the app gives `usePurchaseFlow`.
 *
 * @example
 * const config: PaymentsConfig<"settings"> = { entitlementName: "Pro" };
 */
export type PaymentsConfig<Source extends string = never> = {
  entitlementName: string;
  /**
   * Stands in for the store's entitlement in a development build: `isPro` takes its value, with no
   * trial, expiry or renewal. A Release build ignores it.
   */
  devOverride?: boolean;
  offerings?: {
    default?: string;
    rescue?: string;
  };
  callbacks?: {
    onError?: (cause: unknown, context: { operation: PaymentsOperation }) => void;
    onCustomerInfoUpdated?: (
      customerInfo: CustomerInfo,
      state: { isPro: boolean; isInTrial: boolean; expirationDate: string | null },
    ) => void;
    onTrackEvent?: (...event: PaymentsEvent<Source>) => void;
  };
};
