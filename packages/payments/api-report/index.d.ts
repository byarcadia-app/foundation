import { JSX, ReactNode } from "react";
import { CustomerInfo, PurchasesPackage } from "react-native-purchases";
type PaymentsErrorCode = "INIT_FAILED" | "CUSTOMER_INFO_FAILED" | "PURCHASE_FAILED" | "OFFERINGS_FAILED" | "TRIAL_ELIGIBILITY_FAILED" | "RESTORE_FAILED";
interface PaymentsError {
  readonly code: PaymentsErrorCode;
  readonly message: string;
  readonly cause?: unknown;
  readonly package?: PurchasesPackage;
}
/**
 * Builds the structured errors this Package hands to `callbacks.onError`.
 *
 * @example
 * onError(errors.PURCHASE_FAILED(cause, pack));
 */
export declare const errors: {
  INIT_FAILED: (cause: unknown) => PaymentsError;
  CUSTOMER_INFO_FAILED: (cause: unknown) => PaymentsError;
  PURCHASE_FAILED: (cause: unknown, pack?: PurchasesPackage) => PaymentsError;
  OFFERINGS_FAILED: (cause: unknown) => PaymentsError;
  TRIAL_ELIGIBILITY_FAILED: (cause: unknown) => PaymentsError;
  RESTORE_FAILED: (cause: unknown) => PaymentsError;
};
declare const defaultTranslations: {
  purchaseError: {
    title: string;
    message: string;
  };
  restoreError: {
    title: string;
    message: string;
  };
};
type PaymentsTranslations = typeof defaultTranslations;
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
/**
 * Each event this Package tracks, by name, with its params. `Source` is the union of sources the app
 * gives `useRestore`; the paywalls add `"paywall"` and `"rescue_paywall"`.
 */
interface PaymentsEventMap<Source extends string = never> {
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
}
/**
 * One tracked event as `onTrackEvent` receives it. A handler that takes `(name, params)` sees
 * `params` narrow with `name`.
 */
type PaymentsEvent<Source extends string = never> = { [Name in keyof PaymentsEventMap]: [name: Name, params: PaymentsEventMap<Source>[Name]]; }[keyof PaymentsEventMap];
/**
 * Props of `PaymentsProvider`. `Source` is the union of sources the app gives `useRestore`.
 *
 * @example
 * const config: PaymentsConfig<"settings"> = { entitlementName: "Pro" };
 */
interface PaymentsConfig<Source extends string = never> {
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
    onCustomerInfoUpdated?: (customerInfo: CustomerInfo, state: {
      isPro: boolean;
      isInTrial: boolean;
      expirationDate: string | null;
    }) => void;
    onTrackEvent?: (...event: PaymentsEvent<Source>) => void;
  };
  translations?: Partial<PaymentsTranslations>;
}
interface PaymentsContextValue {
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
  /** `true` on success, `false` on a failure, `undefined` when the person cancelled. */
  purchasePackage: (pack: PurchasesPackage) => Promise<boolean | undefined>;
  restorePurchases: () => Promise<boolean>;
  translations: typeof defaultTranslations;
  onTrackEvent?: (...event: PaymentsEvent<string>) => void;
  onError?: (error: PaymentsError) => void;
  offeringsConfig: {
    default: string;
    rescue: string;
  };
}
interface PaymentsProviderProps<Source extends string> extends PaymentsConfig<Source> {
  children: ReactNode;
}
/**
 * Reads the person's customer info once the app has configured RevenueCat, and shares entitlement
 * state with every hook of this Package below it. `Source` is the union the app gives `useRestore`.
 */
export declare const PaymentsProvider: <Source extends string = never>({ children, entitlementName, devOverride, offerings, callbacks, translations: translationOverrides }: PaymentsProviderProps<Source>) => JSX.Element;
/**
 * Entitlement state and purchase actions from the nearest `PaymentsProvider`.
 */
export declare const usePayments: () => PaymentsContextValue;
/**
 * Whether `apiKey` is a RevenueCat Test Store key in a Release build, where RevenueCat aborts the
 * app it configures with one. The README's quick start shows the app's guard around `configure`.
 */
export declare const isTestStoreKeyInRelease: (apiKey: string | undefined) => boolean;
interface UseOfferingsOptions {
  refetchKey?: string | number;
}
interface UseOfferingsResult {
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
}
/**
 * The default and rescue offerings, whether this person can still get each free trial, and the
 * savings between plans. Loading from the first render until everything has arrived.
 */
export declare const useOfferings: (options?: UseOfferingsOptions) => UseOfferingsResult;
interface UsePaywallOptions {
  monthlyOffer?: PurchasesPackage;
  annualOffer?: PurchasesPackage;
  onClose?: () => void;
  onPurchaseSuccess?: (subscriptionType: "monthly" | "annual") => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
}
interface UsePaywallResult {
  subscriptionType: "monthly" | "annual";
  isPurchasing: boolean;
  handleSubscriptionTypeChange: (type: "monthly" | "annual") => void;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<void>;
  handlePurchasePackage: () => Promise<void>;
}
/**
 * Drives the main paywall: the chosen plan, purchase, restore, close and legal links. A cancelled
 * purchase is tracked as `paywall_purchase_cancelled` and calls no failure callback.
 */
export declare const usePaywall: ({ monthlyOffer, annualOffer, onClose, onPurchaseSuccess, onPurchaseFailed, onRestoreSuccess, onRestoreFailed, termsUrl, privacyUrl }: UsePaywallOptions) => UsePaywallResult;
interface UseRescuePaywallOptions {
  rescueOffer?: PurchasesPackage;
  onClose?: () => void;
  onPurchaseSuccess?: () => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
}
interface UseRescuePaywallResult {
  isPurchasing: boolean;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<void>;
  handlePurchasePackage: () => Promise<void>;
}
/**
 * Drives the rescue paywall for a single discounted package. A cancelled purchase is tracked as
 * `paywall_purchase_cancelled` and calls no failure callback.
 */
export declare const useRescuePaywall: ({ rescueOffer, onClose, onPurchaseSuccess, onPurchaseFailed, onRestoreSuccess, onRestoreFailed, termsUrl, privacyUrl }: UseRescuePaywallOptions) => UseRescuePaywallResult;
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
export declare const useRestore: <Source extends string = never>({ source, onRestoreSuccess, onRestoreFailed }: UseRestoreOptions<Source>) => UseRestoreResult;
export type { PaymentsConfig, PaymentsError, PaymentsErrorCode, PaymentsEvent, PaymentsEventMap, PaymentsEventParams, PaymentsTranslations };