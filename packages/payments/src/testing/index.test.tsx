import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vite-plus/test";

import { PaymentsProvider, useOfferings, usePaywall, usePayments } from "#src/index.ts";
import Purchases, {
  customerInfo,
  emitCustomerInfo,
  ENTITLEMENT,
  entitlement,
  purchaseResult,
  resetFakePurchases,
  standardOfferings,
} from "#src/testing/index.ts";

/** A paywall screen as a Consumer App writes one, reduced to its price button and Pro state. */
function Paywall() {
  const { isPro } = usePayments();
  const { annualOffer, monthlyOffer } = useOfferings();
  const { handlePurchasePackage } = usePaywall({ annualOffer, monthlyOffer });

  if (isPro) {
    return <output aria-label={ENTITLEMENT} />;
  }

  return (
    <button type="button" disabled={!annualOffer} onClick={() => void handlePurchasePackage()}>
      {annualOffer?.product.priceString}
    </button>
  );
}

function renderPaywall() {
  render(
    <PaymentsProvider entitlementName={ENTITLEMENT}>
      <Paywall />
    </PaymentsProvider>,
  );
}

// Imports only the two public entries, as a Consumer App does: its test config points
// `react-native-purchases` at `./testing`, and the fake takes its answers without a test runner.
describe("the ./testing entry", () => {
  beforeEach(() => {
    resetFakePurchases();
  });

  it("makes a person Pro once they buy the annual plan", async () => {
    Purchases.getOfferings = () => Promise.resolve(standardOfferings());
    Purchases.purchasePackage = (pkg) =>
      Promise.resolve(purchaseResult(customerInfo([entitlement()]), pkg));
    renderPaywall();

    fireEvent.click(await screen.findByRole("button", { name: "99,99 zł" }));

    expect(await screen.findByRole("status", { name: ENTITLEMENT })).toBeDefined();
  });

  it("shows Pro when RevenueCat reports the entitlement", async () => {
    Purchases.getOfferings = () => Promise.resolve(standardOfferings());
    renderPaywall();
    await screen.findByRole("button", { name: "99,99 zł" });

    act(() => emitCustomerInfo(customerInfo([entitlement()])));

    expect(screen.getByRole("status", { name: ENTITLEMENT })).toBeDefined();
  });
});
