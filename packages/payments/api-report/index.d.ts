import { a as PaymentsPurchases, c as PaymentsError, i as PaymentsEventParams, l as PaymentsErrorCode, n as PaymentsEvent, o as PurchaseOutcome, r as PaymentsEventMap, s as RestoreOutcome, t as PaymentsConfig, u as PaymentsOperation } from "./types-BqnhgUIb.js";
import { JSX, ReactNode } from "react";
import { PurchasesPackage } from "react-native-purchases";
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
 * Reads the person's customer info from `purchases` once the app has configured RevenueCat, and
 * shares entitlement state with every hook of this Package below it. `Source` is the union the app gives `usePurchaseFlow`.
 */
export declare const PaymentsProvider: <Source extends string = never>({ children, purchases, entitlementName, devOverride, offerings, callbacks }: PaymentsProviderProps<Source>) => JSX.Element;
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
export type { PaymentsConfig, PaymentsError, PaymentsErrorCode, PaymentsEvent, PaymentsEventMap, PaymentsEventParams, PaymentsOperation, PaymentsPurchases, PurchaseOutcome, RestoreOutcome };