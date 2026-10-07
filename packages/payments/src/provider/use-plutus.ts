import { use } from "react";

import { PlutusContext, type PlutusContextValue } from "./plutus-provider.tsx";

/**
 * Entitlement state and purchase actions from the nearest `PlutusProvider`.
 *
 * @example
 * const { isPro, isCustomerInfoLoaded, expirationDate } = usePlutus();
 * if (isCustomerInfoLoaded && isPro) {
 *   showProBadge(expirationDate);
 * }
 */
export const usePlutus = (): PlutusContextValue => {
  const context = use(PlutusContext);

  if (!context) {
    throw new Error("usePlutus must be used within a PlutusProvider");
  }

  return context;
};
