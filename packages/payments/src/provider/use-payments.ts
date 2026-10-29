import { use } from "react";

import { PaymentsContext, type PaymentsContextValue } from "./payments-provider.tsx";

/**
 * Entitlement state and purchase actions from the nearest `PaymentsProvider`.
 */
export const usePayments = (): PaymentsContextValue => {
  const context = use(PaymentsContext);

  if (!context) {
    throw new Error("usePayments must be used within a PaymentsProvider");
  }

  return context;
};
