import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";

import type { PaymentsConfig } from "#src/provider/config.ts";
import { PaymentsProvider } from "#src/provider/payments-provider.tsx";
import { ENTITLEMENT } from "#src/testing/index.ts";

import { purchases } from "./spied-purchases.ts";

export type ProviderProps = Partial<PaymentsConfig>;

/**
 * Renders a hook inside a `PaymentsProvider`. The props object is created once, so callbacks keep
 * their identity across re-renders the way a memoizing app passes them.
 */
export function renderInPayments<Result>(hook: () => Result, props: ProviderProps = {}) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PaymentsProvider purchases={purchases} entitlementName={ENTITLEMENT} {...props}>
      {children}
    </PaymentsProvider>
  );

  return renderHook(hook, { wrapper });
}
