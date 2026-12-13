import type { PURCHASES_ERROR_CODE } from "react-native-purchases";

import type { PaymentsOperation } from "./errors.ts";

// The SDK's codes for a device that cannot reach RevenueCat; the type holds each to its enum member.
const OFFLINE_CODES: ReadonlySet<string> = new Set<
  `${PURCHASES_ERROR_CODE.NETWORK_ERROR}` | `${PURCHASES_ERROR_CODE.OFFLINE_CONNECTION_ERROR}`
>(["10", "35"]);

const hasCode = (cause: unknown): cause is { code: string } =>
  typeof cause === "object" && cause !== null && "code" in cause && typeof cause.code === "string";

const isOffline = (cause: unknown): boolean => hasCode(cause) && OFFLINE_CODES.has(cause.code);

/**
 * Whether an `onError` failure belongs in the app's error reports, by the README's policy: a read
 * that failed offline and a failed trial check pass, and so does a start that failed because the
 * app, with `isConfigured` false, never configured RevenueCat.
 */
export const shouldReportPaymentsError = (
  cause: unknown,
  context: { operation: PaymentsOperation; isConfigured: boolean },
): boolean => {
  switch (context.operation) {
    case "init":
      return context.isConfigured;
    case "offerings":
    case "customerInfo":
      return !isOffline(cause);
    case "trialEligibility":
      return false;
    case "purchase":
    case "restore":
    case "customerInfoUpdated":
    case "purchaseApproved":
    case "trackEvent":
      return true;
  }
};
