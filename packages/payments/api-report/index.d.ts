import { JSX, ReactNode } from "react";
import { a as PaymentsEvent, c as PaymentsError, i as PendingPurchaseStorage, l as PaymentsErrorCode, n as PaymentsPurchases, o as PaymentsEventMap, r as PendingPurchase, s as PaymentsEventParams, t as PaymentsConfig, u as PaymentsOperation } from "./config-9793f31f.js";
import { PurchasesPackage } from "react-native-purchases";
/**
 * What the Package knows of the entitlement. `"inactive"` is RevenueCat's answer that this person
 * has none. `"loading"`: the start-up read still runs. `"unknown"`: that read failed or the SDK
 * never started, so the person may have bought; a restore can still answer.
 */
type EntitlementStatus = "loading" | "active" | "inactive" | "unknown";
type PaymentsContextValue = {
  isPro: boolean;
  isInTrial: boolean;
  /** The entitlement has no end date: a Lifetime unlock. Always false while `devOverride` stands in. */
  isLifetime: boolean;
  /** Gate a feature on it: it tells a person who has not bought from one not known yet. */
  entitlementStatus: EntitlementStatus;
  /** The SDK is configured. Says nothing yet about the person's entitlement. */
  isReady: boolean;
  /** Customer info has arrived, so `isPro` and `isInTrial` are known. */
  isCustomerInfoLoaded: boolean;
  /**
   * When the entitlement ends, in ISO 8601: the trial's end while in a trial. Null without the
   * entitlement, and null with it when it has no end date, a Lifetime unlock.
   */
  expirationDate: string | null;
  /**
   * Whether the entitlement renews: false once a trial or subscription is cancelled; null without
   * one. It does not tell a Lifetime unlock apart: read `isLifetime`.
   */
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
export declare const PaymentsProvider: <Source extends string = never>({ children, purchases, entitlementName, devOverride, offerings, pendingPurchaseStorage, callbacks }: PaymentsProviderProps<Source>) => JSX.Element;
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
  /** How long a load runs before `isLate` turns true, such as a price that never comes offline. */
  lateAfterMs?: number;
};
type UseOfferingsResult = {
  isLoading: boolean;
  /** A load has run `lateAfterMs` without settling; false without the option. */
  isLate: boolean;
  error: PaymentsError | null;
  refetch: () => void;
  monthlyOffer: PurchasesPackage | undefined;
  annualOffer: PurchasesPackage | undefined;
  /** The Lifetime unlock of the default offering. */
  lifetimeOffer: PurchasesPackage | undefined;
  /** The annual plan of the rescue offering. */
  rescueOffer: PurchasesPackage | undefined;
  /** The Lifetime unlock of the rescue offering. */
  rescueLifetimeOffer: PurchasesPackage | undefined;
  monthlyHasTrial: boolean;
  annualHasTrial: boolean;
  annualDiscountPercentage: number | undefined;
  rescueOffsetDiscountPercentage: number | undefined;
  /** How much `rescueLifetimeOffer` saves over `lifetimeOffer`, floored. */
  rescueLifetimeDiscountPercentage: number | undefined;
};
/**
 * The plans of the default and rescue offerings, whether this person can still get each free trial,
 * and the savings between plans. Loading from the first render until everything has arrived.
 */
export declare const useOfferings: (options?: UseOfferingsOptions) => UseOfferingsResult;
type PendingAction = "purchase" | "restore";
/**
 * How a purchase ends: `"pending"` when the store waits for approval, such as Ask to Buy, and
 * `"busy"` when another purchase or restore already runs, so nothing started.
 */
type PurchaseOutcome = "purchased" | "pending" | "cancelled" | "failed" | "busy";
/** How a restore ends: `"nothingFound"` is a store that answered without the entitlement. */
type RestoreOutcome = "restored" | "nothingFound" | "failed" | "busy";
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
/**
 * The one way to purchase or restore: each action resolves a named outcome and never rejects. A call
 * while another runs under the provider resolves `"busy"`. `source` is one of the app's `Source`
 * union and goes on each restore event.
 */
export declare const usePurchaseFlow: <Source extends string = never>(source: NoInfer<Source>) => PurchaseFlow;
type SubscriptionType = "monthly" | "annual";
type SharedPaywallOptions = {
  onClose?: () => void;
  /** The Terms of Use: Apple wants both links in an app that sells a subscription. */
  termsUrl: string;
  /** The Privacy Policy. */
  privacyUrl: string;
};
/** The main paywall: a monthly and an annual plan to pick from. */
type MainPaywallOptions = {
  variant: "main";
  monthlyOffer?: PurchasesPackage | undefined;
  annualOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;
/**
 * The rescue paywall: one discounted package, `rescueOffer` or `rescueLifetimeOffer` of
 * `useOfferings`. Its package type names the plan the purchase events carry.
 */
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
 * Drives a paywall: purchase, restore, close and legal links. `variant: "main"` adds the chosen plan,
 * monthly or annual; `"rescue"` sells its one package, annual or lifetime. A purchase or restore
 * resolves `usePurchaseFlow`'s outcome; with no offer for the chosen plan it resolves `"failed"`.
 */
export declare function usePaywall(options: MainPaywallOptions): MainPaywallResult;
export declare function usePaywall(options: RescuePaywallOptions): PaywallActions;
/**
 * Whether an `onError` failure belongs in the app's error reports, by the README's policy: a read
 * that failed offline and a failed trial check pass, and so does a start that failed because the
 * app, with `isConfigured` false, never configured RevenueCat.
 */
export declare const shouldReportPaymentsError: (cause: unknown, context: {
  operation: PaymentsOperation;
  isConfigured: boolean;
}) => boolean;
export type { EntitlementStatus, PaymentsConfig, PaymentsError, PaymentsErrorCode, PaymentsEvent, PaymentsEventMap, PaymentsEventParams, PaymentsOperation, PaymentsPurchases, PendingPurchase, PendingPurchaseStorage, PurchaseOutcome, RestoreOutcome };