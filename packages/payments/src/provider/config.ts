import type Purchases from "react-native-purchases";
import type { CustomerInfo } from "react-native-purchases";

import type { PaymentsOperation } from "#src/errors/errors.ts";
import type { PaymentsEvent } from "#src/events/events.ts";

import type { PendingPurchaseStorage } from "./pending-purchase.ts";

/**
 * The SDK calls and enums this Package uses, taken from the class the app configured. `configure`
 * and `setLogLevel` are left out: the Package never configures the SDK (ADR 0007). Each enum is
 * narrowed to the members the Package reads, so a fake that holds only those fits.
 */
export type PaymentsPurchases = Pick<
  typeof Purchases,
  | "isConfigured"
  | "addCustomerInfoUpdateListener"
  | "removeCustomerInfoUpdateListener"
  | "getCustomerInfo"
  | "getOfferings"
  | "purchasePackage"
  | "restorePurchases"
  | "checkTrialOrIntroductoryPriceEligibility"
> & {
  PURCHASES_ERROR_CODE: Pick<
    typeof Purchases.PURCHASES_ERROR_CODE,
    "PURCHASE_CANCELLED_ERROR" | "PAYMENT_PENDING_ERROR"
  >;
  PACKAGE_TYPE: Pick<typeof Purchases.PACKAGE_TYPE, "ANNUAL" | "MONTHLY" | "LIFETIME">;
  INTRO_ELIGIBILITY_STATUS: Pick<
    typeof Purchases.INTRO_ELIGIBILITY_STATUS,
    "INTRO_ELIGIBILITY_STATUS_ELIGIBLE"
  >;
};

/**
 * Props of `PaymentsProvider`. `Source` is the union of sources the app gives `usePurchaseFlow`.
 *
 * @example
 * const config: PaymentsConfig<"settings"> = { purchases: Purchases, entitlementName: "Pro" };
 */
export type PaymentsConfig<Source extends string = never> = {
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
  /**
   * Keeps the purchase that waits for approval, so `onPurchaseApproved` still runs for it after a
   * restart. Without it the wait lasts as long as the app stays open.
   */
  pendingPurchaseStorage?: PendingPurchaseStorage;
  callbacks?: {
    onError?: (cause: unknown, context: { operation: PaymentsOperation }) => void;
    onCustomerInfoUpdated?: (
      customerInfo: CustomerInfo,
      state: { isPro: boolean; isInTrial: boolean; expirationDate: string | null },
    ) => void;
    onTrackEvent?: (...event: PaymentsEvent<Source>) => void;
    /**
     * The store approved a purchase that resolved `"pending"`, at most 7 days after the ask, and the
     * entitlement is active. Called once for each purchase that waits.
     */
    onPurchaseApproved?: () => void;
  };
};
