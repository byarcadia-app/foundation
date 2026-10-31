import type { CustomerInfo } from "react-native-purchases";

import type { PaymentsError } from "./errors.ts";
import type { PaymentsTranslations } from "./translations.ts";

/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
export type PaymentsEventParams = Record<string, string | number | boolean>;

type PlanType = "monthly" | "annual";

/** A paywall purchase: the main paywall names its plan, the rescue paywall has one. */
type PaywallPurchase = { type: PlanType; is_rescue_offer: false } | { is_rescue_offer: true };

/** Where a restore starts: `"paywall"`, `"rescue_paywall"`, or the source the app gives `useRestore`. */
type RestoreSource = { source: string };

/** A paywall screen: the main one or the rescue one. */
type PaywallScreen = { is_rescue_offer: boolean };

/** Each event this Package tracks, by name, with its params. */
export interface PaymentsEventMap {
  paywall_subscription_type_changed: { type: PlanType };
  paywall_purchase_package: PaywallPurchase;
  paywall_purchase_success: PaywallPurchase;
  paywall_purchase_cancelled: PaywallPurchase;
  paywall_purchase_failed: PaywallPurchase;
  paywall_close_button_pressed: PaywallScreen;
  paywall_terms_pressed: PaywallScreen;
  paywall_privacy_pressed: PaywallScreen;
  restore_purchases: RestoreSource;
  restore_purchases_success: RestoreSource;
  restore_failed: RestoreSource;
}

/**
 * One tracked event as `onTrackEvent` receives it. A handler that takes `(name, params)` sees
 * `params` narrow with `name`.
 */
export type PaymentsEvent = {
  [Name in keyof PaymentsEventMap]: [name: Name, params: PaymentsEventMap[Name]];
}[keyof PaymentsEventMap];

/**
 * Props of `PaymentsProvider`.
 *
 * @example
 * const config: PaymentsConfig = { entitlementName: "Pro" };
 */
export interface PaymentsConfig {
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
    onError?: (error: PaymentsError) => void;
    onCustomerInfoUpdated?: (
      customerInfo: CustomerInfo,
      state: { isPro: boolean; isInTrial: boolean; expirationDate: string | null },
    ) => void;
    onTrackEvent?: (...event: PaymentsEvent) => void;
  };
  translations?: Partial<PaymentsTranslations>;
}
