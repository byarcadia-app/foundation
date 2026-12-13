import Purchases, { CustomerInfo, PurchasesPackage } from "react-native-purchases";
type PaymentsErrorCode = "INIT_FAILED" | "CUSTOMER_INFO_FAILED" | "PURCHASE_FAILED" | "PURCHASE_NOT_ENTITLED" | "OFFERINGS_FAILED" | "TRIAL_ELIGIBILITY_FAILED" | "RESTORE_FAILED";
/**
 * What `callbacks.onError` reports. A store failure names its call; a throw from a callback of the
 * app names that callback, without `on`: `onTrackEvent` reports as `"trackEvent"`.
 */
type PaymentsOperation = "init" | "customerInfo" | "purchase" | "offerings" | "trialEligibility" | "restore" | "customerInfoUpdated" | "purchaseApproved" | "trackEvent";
type PaymentsError = {
  readonly code: PaymentsErrorCode;
  readonly message: string;
  readonly cause?: unknown;
  readonly package?: PurchasesPackage;
};
/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
type PaymentsEventParams = Record<string, string | number | boolean>;
type PlanType = "monthly" | "annual";
/**
 * A purchase: a plan of the default offering, or of the rescue offering, whose annual plan is
 * `"rescue"` and whose Lifetime unlock is `"rescue_lifetime"`.
 */
type PaywallPurchase = {
  type: PlanType | "lifetime";
  is_rescue_offer: false;
} | {
  type: "rescue" | "rescue_lifetime";
  is_rescue_offer: true;
};
/** Where a restore starts: `"paywall"`, `"rescue_paywall"`, or a source of the app's own union. */
type RestoreParams<Source extends string> = {
  source: "paywall" | "rescue_paywall" | Source;
};
/** A paywall screen: the main one or the rescue one. */
type PaywallScreen = {
  is_rescue_offer: boolean;
};
/**
 * How a purchase ends: `"pending"` when the store waits for approval, such as Ask to Buy, and
 * `"busy"` when another purchase or restore already runs, so nothing started.
 */
type PurchaseOutcome = "purchased" | "pending" | "cancelled" | "failed" | "busy";
/** How a restore ends: `"nothingFound"` is a store that answered without the entitlement. */
type RestoreOutcome = "restored" | "nothingFound" | "failed" | "busy";
/**
 * Each event this Package tracks, by name, with its params. `Source` is the union of sources the app
 * gives `usePurchaseFlow`; the paywalls add `"paywall"` and `"rescue_paywall"`.
 */
type PaymentsEventMap<Source extends string = never> = {
  paywall_subscription_type_changed: {
    type: PlanType;
  };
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
type PaymentsEvent<Source extends string = never> = { [Name in keyof PaymentsEventMap]: [name: Name, params: PaymentsEventMap<Source>[Name]]; }[keyof PaymentsEventMap];
/**
 * The SDK calls and enums this Package uses, taken from the class the app configured. `configure`
 * and `setLogLevel` are left out: the Package never configures the SDK (ADR 0007). Each enum is
 * narrowed to the members the Package reads, so a fake that holds only those fits.
 */
type PaymentsPurchases = Pick<typeof Purchases, "isConfigured" | "addCustomerInfoUpdateListener" | "removeCustomerInfoUpdateListener" | "getCustomerInfo" | "getOfferings" | "purchasePackage" | "restorePurchases" | "checkTrialOrIntroductoryPriceEligibility"> & {
  PURCHASES_ERROR_CODE: Pick<typeof Purchases.PURCHASES_ERROR_CODE, "PURCHASE_CANCELLED_ERROR" | "PAYMENT_PENDING_ERROR">;
  PACKAGE_TYPE: Pick<typeof Purchases.PACKAGE_TYPE, "ANNUAL" | "MONTHLY" | "LIFETIME">;
  INTRO_ELIGIBILITY_STATUS: Pick<typeof Purchases.INTRO_ELIGIBILITY_STATUS, "INTRO_ELIGIBILITY_STATUS_ELIGIBLE">;
};
/**
 * Props of `PaymentsProvider`. `Source` is the union of sources the app gives `usePurchaseFlow`.
 *
 * @example
 * const config: PaymentsConfig<"settings"> = { purchases: Purchases, entitlementName: "Pro" };
 */
type PaymentsConfig<Source extends string = never> = {
  /** The instance the app configured at its root, as `purchases={Purchases}`. The provider waits for it. */
  purchases: PaymentsPurchases;
  entitlementName: string;
  /**
   * Stands in for the store's entitlement in a development build: `isPro` takes its value, with no
   * trial, expiry, renewal or Lifetime unlock. A Release build ignores it.
   */
  devOverride?: boolean;
  offerings?: {
    default?: string;
    rescue?: string;
  };
  callbacks?: {
    onError?: (cause: unknown, context: {
      operation: PaymentsOperation;
    }) => void;
    onCustomerInfoUpdated?: (customerInfo: CustomerInfo, state: {
      isPro: boolean;
      isInTrial: boolean;
      expirationDate: string | null;
    }) => void;
    onTrackEvent?: (...event: PaymentsEvent<Source>) => void;
    /** The entitlement arrived for a purchase that resolved `"pending"`, such as a parent's approval. */
    onPurchaseApproved?: () => void;
  };
};
export { PaymentsPurchases as a, PaymentsError as c, PaymentsEventParams as i, PaymentsErrorCode as l, PaymentsEvent as n, PurchaseOutcome as o, PaymentsEventMap as r, RestoreOutcome as s, PaymentsConfig as t, PaymentsOperation as u };