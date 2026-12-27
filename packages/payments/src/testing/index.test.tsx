import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { PaymentsProvider, useOfferings, usePaywall, usePayments } from "#src/index.ts";

import {
  createFakePurchases,
  customerInfo,
  ENTITLEMENT,
  entitlement,
  purchaseResult,
  purchasesError,
  PURCHASES_ERROR_CODE,
  standardOfferings,
  type FakePurchases,
} from "./index.ts";

/** A paywall screen as a Consumer App writes one, reduced to its price button and Pro state. */
function Paywall() {
  const { isPro } = usePayments();
  const { annualOffer, monthlyOffer } = useOfferings();
  const { handlePurchasePackage } = usePaywall({
    variant: "main",
    annualOffer,
    monthlyOffer,
    termsUrl: "https://example.com/terms",
    privacyUrl: "https://example.com/privacy",
  });

  if (isPro) {
    return <output aria-label={ENTITLEMENT} />;
  }

  return (
    <button type="button" disabled={!annualOffer} onClick={() => void handlePurchasePackage()}>
      {annualOffer?.product.priceString}
    </button>
  );
}

function renderPaywall(purchases: FakePurchases) {
  render(
    <PaymentsProvider purchases={purchases} entitlementName={ENTITLEMENT}>
      <Paywall />
    </PaymentsProvider>,
  );
}

// Imports only the two public entries, as a Consumer App does: the fake takes its answers without a
// test runner, and each test makes its own.
describe("the ./testing entry", () => {
  it("makes a person Pro once they buy the annual plan", async () => {
    const purchases = createFakePurchases({ offerings: standardOfferings() });
    purchases.purchasePackage = (pkg) =>
      Promise.resolve(purchaseResult(customerInfo([entitlement()]), pkg));
    renderPaywall(purchases);

    fireEvent.click(await screen.findByRole("button", { name: "99,99 zł" }));

    expect(await screen.findByRole("status", { name: ENTITLEMENT })).toBeDefined();
  });

  it("shows Pro when RevenueCat reports the entitlement", async () => {
    const purchases = createFakePurchases({ offerings: standardOfferings() });
    renderPaywall(purchases);
    await screen.findByRole("button", { name: "99,99 zł" });

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));

    expect(screen.getByRole("status", { name: ENTITLEMENT })).toBeDefined();
  });

  it("starts from the state it is given, and no call leaks into another instance", async () => {
    const first = createFakePurchases({ isConfigured: false });
    const second = createFakePurchases();

    expect(await first.isConfigured()).toBe(false);
    expect(await second.isConfigured()).toBe(true);

    first.addCustomerInfoUpdateListener(() => {});

    expect(first.listenerCount()).toBe(1);
    expect(second.listenerCount()).toBe(0);
  });

  it("rejects a call it has no answer for, naming it", async () => {
    await expect(createFakePurchases().getOfferings()).rejects.toThrow(/Purchases\.getOfferings/);
  });
});

// The values the SDK's enum holds, and what its errors carry.
describe("purchasesError", () => {
  it.each([
    ["PURCHASE_CANCELLED_ERROR", "1"],
    ["STORE_PROBLEM_ERROR", "2"],
    ["PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR", "5"],
    ["NETWORK_ERROR", "10"],
  ] as const)("throws %s as the SDK does", (name, code) => {
    expect(PURCHASES_ERROR_CODE[name]).toBe(code);
    expect(purchasesError(PURCHASES_ERROR_CODE[name])).toMatchObject({
      code,
      userCancelled: name === "PURCHASE_CANCELLED_ERROR",
    });
  });
});
