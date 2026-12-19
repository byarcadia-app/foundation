/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
export type PaymentsEventParams = Record<string, string | number | boolean>;

type PlanType = "monthly" | "annual";

/**
 * A purchase: a plan of the default offering, or of the rescue offering, whose annual plan is
 * `"rescue"` and whose Lifetime unlock is `"rescue_lifetime"`.
 */
type PaywallPurchase =
  | { type: PlanType | "lifetime"; is_rescue_offer: false }
  | { type: "rescue" | "rescue_lifetime"; is_rescue_offer: true };

/** Where a restore starts: `"paywall"`, `"rescue_paywall"`, or a source of the app's own union. */
type RestoreParams<Source extends string> = { source: "paywall" | "rescue_paywall" | Source };

/** A paywall screen: the main one or the rescue one. */
type PaywallScreen = { is_rescue_offer: boolean };

/**
 * Each event this Package tracks, by name, with its params. `Source` is the union of sources the app
 * gives `usePurchaseFlow`; the paywalls add `"paywall"` and `"rescue_paywall"`.
 */
export type PaymentsEventMap<Source extends string = never> = {
  paywall_subscription_type_changed: { type: PlanType };
  paywall_purchase_package: PaywallPurchase;
  paywall_purchase_success: PaywallPurchase;
  paywall_purchase_pending: PaywallPurchase;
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
