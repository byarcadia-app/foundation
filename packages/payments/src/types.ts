import type { CustomerInfo, LOG_LEVEL } from "react-native-purchases";

import type { PaymentsError } from "./errors.ts";
import type { PaymentsTranslations } from "./translations.ts";

/**
 * Props of `PaymentsProvider`.
 *
 * @example
 * const config: PaymentsConfig = { apiKey: "appl_…", entitlementName: "Pro" };
 */
export interface PaymentsConfig {
  apiKey: string;
  entitlementName: string;
  logLevel?: LOG_LEVEL;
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
    onTrackEvent?: (name: string, params?: Record<string, unknown>) => void;
  };
  translations?: Partial<PaymentsTranslations>;
}
