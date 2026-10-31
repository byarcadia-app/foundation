import type { CustomerInfo } from "react-native-purchases";

import type { PaymentsError } from "./errors.ts";
import type { PaymentsTranslations } from "./translations.ts";

/** The params an event reaches `onTrackEvent` with: flat values an analytics call takes as is. */
export type PaymentsEventParams = Record<string, string | number | boolean>;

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
    onTrackEvent?: (name: string, params?: PaymentsEventParams) => void;
  };
  translations?: Partial<PaymentsTranslations>;
}
