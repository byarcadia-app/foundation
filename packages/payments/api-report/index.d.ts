import { JSX, ReactNode } from "react";
import { CustomerInfo, PurchasesPackage } from "react-native-purchases";
type PaymentsErrorCode = "INIT_FAILED" | "CUSTOMER_INFO_FAILED" | "PURCHASE_FAILED" | "PURCHASE_NOT_ENTITLED" | "OFFERINGS_FAILED" | "TRIAL_ELIGIBILITY_FAILED" | "RESTORE_FAILED";
/**
 * What `callbacks.onError` reports. A store failure names its call; a throw from a callback of the
 * app names that callback, without `on`: `onTrackEvent` reports as `"trackEvent"`.
 */
type PaymentsOperation = "init" | "customerInfo" | "purchase" | "offerings" | "trialEligibility" | "restore" | "customerInfoUpdated" | "trackEvent";
type PaymentsError = {
  readonly code: PaymentsErrorCode;
  readonly message: string;
  readonly cause?: unknown;
  readonly package?: PurchasesPackage;
};
/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
type PaymentsEventParams = Record<string, string | number | boolean>;
type PlanType = "monthly" | "annual";
/** A paywall purchase: the main paywall names the plan, the rescue paywall's plan is `"rescue"`. */
type PaywallPurchase = {
  type: PlanType;
  is_rescue_offer: false;
} | {
  type: "rescue";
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
/** How a purchase ends: `"busy"` when another purchase or restore already runs, so nothing started. */
type PurchaseOutcome = "purchased" | "cancelled" | "failed" | "busy";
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
 * Props of `PaymentsProvider`. `Source` is the union of sources the app gives `usePurchaseFlow`.
 *
 * @example
 * const config: PaymentsConfig<"settings"> = { entitlementName: "Pro" };
 */
type PaymentsConfig<Source extends string = never> = {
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
    onError?: (cause: unknown, context: {
      operation: PaymentsOperation;
    }) => void;
    onCustomerInfoUpdated?: (customerInfo: CustomerInfo, state: {
      isPro: boolean;
      isInTrial: boolean;
      expirationDate: string | null;
    }) => void;
    onTrackEvent?: (...event: PaymentsEvent<Source>) => void;
  };
};
type PaymentsContextValue = {
  isPro: boolean;
  isInTrial: boolean;
  /** The SDK is configured. Says nothing yet about the person's entitlement. */
  isReady: boolean;
  /** Customer info has arrived, so `isPro` and `isInTrial` are known. */
  isCustomerInfoLoaded: boolean;
  /** When the entitlement ends, in ISO 8601 — the trial's end while in a trial. */
  expirationDate: string | null;
  /** Whether the entitlement renews: false once a trial or subscription is cancelled; null without one. */
  willRenew: boolean | null;
  /** The `INIT_FAILED` error when the SDK could not start; `isReady` then stays false. */
  initError: PaymentsError | null;
  /** The `CUSTOMER_INFO_FAILED` error of the start-up read, such as offline with no cache; null once customer info arrives. */
  customerInfoError: PaymentsError | null;
  managementURL: string | null;
};
type PaymentsProviderProps<Source extends string> = {
  children: ReactNode;
} & PaymentsConfig<Source>;
/**
 * Reads the person's customer info once the app has configured RevenueCat, and shares entitlement
 * state with every hook of this Package below it. `Source` is the union the app gives `usePurchaseFlow`.
 */
export declare const PaymentsProvider: <Source extends string = never>({ children, entitlementName, devOverride, offerings, callbacks }: PaymentsProviderProps<Source>) => JSX.Element;
/**
 * Entitlement state from the nearest `PaymentsProvider`.
 */
export declare const usePayments: () => PaymentsContextValue;
/**
 * Whether `apiKey` is a RevenueCat Test Store key in a Release build, where RevenueCat aborts the
 * app it configures with one. The README's quick start shows the app's guard around `configure`.
 */
export declare const isTestStoreKeyInRelease: (apiKey: string | undefined) => boolean;
type UseOfferingsOptions = {
  refetchKey?: string | number;
};
type UseOfferingsResult = {
  isLoading: boolean;
  error: PaymentsError | null;
  refetch: () => void;
  monthlyOffer: PurchasesPackage | undefined;
  annualOffer: PurchasesPackage | undefined;
  rescueOffer: PurchasesPackage | undefined;
  monthlyHasTrial: boolean;
  annualHasTrial: boolean;
  annualDiscountPercentage: number | undefined;
  rescueOffsetDiscountPercentage: number | undefined;
};
/**
 * The default and rescue offerings, whether this person can still get each free trial, and the
 * savings between plans. Loading from the first render until everything has arrived.
 */
export declare const useOfferings: (options?: UseOfferingsOptions) => UseOfferingsResult;
type SubscriptionType = "monthly" | "annual";
type SharedPaywallOptions = {
  onClose?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
};
/** The main paywall: a monthly and an annual plan to pick from. */
type MainPaywallOptions = {
  variant: "main";
  monthlyOffer?: PurchasesPackage | undefined;
  annualOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;
/** The rescue paywall: one discounted package. */
type RescuePaywallOptions = {
  variant: "rescue";
  rescueOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;
type PaywallActions = {
  isPurchasing: boolean;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<RestoreOutcome>;
  handlePurchasePackage: () => Promise<PurchaseOutcome>;
};
type MainPaywallResult = {
  subscriptionType: SubscriptionType;
  handleSubscriptionTypeChange: (type: SubscriptionType) => void;
} & PaywallActions;
/**
 * Drives a paywall: purchase, restore, close and legal links. `variant: "main"` adds the chosen
 * plan, `"rescue"` sells its single package. A purchase and a restore resolve the outcome of
 * `usePurchaseFlow`; a purchase with no offer for the chosen plan resolves `"failed"` and does nothing else.
 */
export declare function usePaywall(options: MainPaywallOptions): MainPaywallResult;
export declare function usePaywall(options: RescuePaywallOptions): PaywallActions;
type PendingAction = "purchase" | "restore";
type Plan = "monthly" | "annual" | "rescue";
type PurchaseFlow = {
  /** Buys `pack`; `plan` feeds the purchase events. Never rejects. */
  purchase: (pack: PurchasesPackage, plan: Plan) => Promise<PurchaseOutcome>;
  /** Restores purchases; the hook's `source` feeds the restore events. Never rejects. */
  restore: () => Promise<RestoreOutcome>;
  /** The action that runs under the provider, from any screen. */
  pending: PendingAction | null;
};
/**
 * The one way to purchase or restore: each action resolves a named outcome and never rejects. A call
 * while another runs under the provider resolves `"busy"`. `source` is one of the app's `Source`
 * union and goes on each restore event.
 */
export declare const usePurchaseFlow: <Source extends string = never>(source: NoInfer<Source>) => PurchaseFlow;
export type { PaymentsConfig, PaymentsError, PaymentsErrorCode, PaymentsEvent, PaymentsEventMap, PaymentsEventParams, PaymentsOperation, PurchaseOutcome, RestoreOutcome };