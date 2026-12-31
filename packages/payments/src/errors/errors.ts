import type { PurchasesPackage } from "react-native-purchases";

export type PaymentsErrorCode =
  | "INIT_FAILED"
  | "CUSTOMER_INFO_FAILED"
  | "PURCHASE_FAILED"
  | "PURCHASE_NOT_ENTITLED"
  | "OFFERINGS_FAILED"
  | "TRIAL_ELIGIBILITY_FAILED"
  | "RESTORE_FAILED";

/**
 * What `callbacks.onError` reports. A store failure names its call; a throw from a callback of the
 * app names that callback, without `on`: `onTrackEvent` reports as `"trackEvent"`. A throw from the
 * app's `pendingPurchaseStorage` reports as `"purchaseApproved"`, the notice it keeps.
 */
export type PaymentsOperation =
  | "init"
  | "customerInfo"
  | "purchase"
  | "offerings"
  | "trialEligibility"
  | "restore"
  | "customerInfoUpdated"
  | "purchaseApproved"
  | "trackEvent";

export const operations: Record<PaymentsErrorCode, PaymentsOperation> = {
  INIT_FAILED: "init",
  CUSTOMER_INFO_FAILED: "customerInfo",
  PURCHASE_FAILED: "purchase",
  PURCHASE_NOT_ENTITLED: "purchase",
  OFFERINGS_FAILED: "offerings",
  TRIAL_ELIGIBILITY_FAILED: "trialEligibility",
  RESTORE_FAILED: "restore",
};

export type PaymentsError = {
  readonly code: PaymentsErrorCode;
  readonly message: string;
  readonly cause?: unknown;
  readonly package?: PurchasesPackage;
};

/**
 * Builds the structured errors this Package holds in its hooks' state and reports through
 * `callbacks.onError` as a cause and an operation.
 */
export const errors = {
  INIT_FAILED: (cause: unknown): PaymentsError => ({
    code: "INIT_FAILED",
    message: "Initialization failed",
    cause,
  }),
  CUSTOMER_INFO_FAILED: (cause: unknown): PaymentsError => ({
    code: "CUSTOMER_INFO_FAILED",
    message: "Failed to load customer info",
    cause,
  }),
  PURCHASE_FAILED: (cause: unknown, pack?: PurchasesPackage): PaymentsError => ({
    code: "PURCHASE_FAILED",
    message: "Purchase failed",
    cause,
    ...(pack === undefined ? {} : { package: pack }),
  }),
  PURCHASE_NOT_ENTITLED: (pack: PurchasesPackage): PaymentsError => ({
    code: "PURCHASE_NOT_ENTITLED",
    message: "The store completed the purchase but the entitlement is inactive",
    cause: new Error("Payments: the store completed the purchase but the entitlement is inactive."),
    package: pack,
  }),
  OFFERINGS_FAILED: (cause: unknown): PaymentsError => ({
    code: "OFFERINGS_FAILED",
    message: "Failed to load offerings",
    cause,
  }),
  TRIAL_ELIGIBILITY_FAILED: (cause: unknown): PaymentsError => ({
    code: "TRIAL_ELIGIBILITY_FAILED",
    message: "Failed to check trial eligibility",
    cause,
  }),
  RESTORE_FAILED: (cause: unknown): PaymentsError => ({
    code: "RESTORE_FAILED",
    message: "Restore purchases failed",
    cause,
  }),
};
