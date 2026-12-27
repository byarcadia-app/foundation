import { act } from "@testing-library/react";
import { Linking } from "react-native";
import type { CustomerInfo, MakePurchaseResult } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  PACKAGE_TYPE,
  PURCHASES_ERROR_CODE,
  annualPackage,
  customerInfo,
  entitlement,
  monthlyPackage,
  lifetimeEntitlement,
  purchaseResult,
  purchasesError,
  rescueLifetimePackage,
  rescuePackage,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments } from "#test/render.tsx";
import { purchases } from "#test/spied-purchases.ts";

import { usePaywall, type MainPaywallOptions, type RescuePaywallOptions } from "./use-paywall.ts";

type MainOptions = Omit<MainPaywallOptions, "variant">;
type RescueOptions = Omit<RescuePaywallOptions, "variant">;

const legalLinks = {
  termsUrl: "https://example.com/terms",
  privacyUrl: "https://example.com/privacy",
};

function renderPaywall(options: Partial<MainOptions> = {}) {
  const onTrackEvent = vi.fn();
  const onError = vi.fn();
  const annualOffer = annualPackage();
  const monthlyOffer = monthlyPackage();
  const rendered = renderInPayments(
    () => usePaywall({ variant: "main", annualOffer, monthlyOffer, ...legalLinks, ...options }),
    { callbacks: { onTrackEvent, onError } },
  );

  return { ...rendered, onTrackEvent, onError, annualOffer, monthlyOffer };
}

function renderRescue(options: Partial<RescueOptions> = {}) {
  const onTrackEvent = vi.fn();
  const rescueOffer = options.rescueOffer ?? rescuePackage();
  const rendered = renderInPayments(
    () => usePaywall({ variant: "rescue", rescueOffer, ...legalLinks, ...options }),
    { callbacks: { onTrackEvent } },
  );

  return { ...rendered, onTrackEvent, rescueOffer };
}

describe("usePaywall main", () => {
  it("preselects annual and tracks a switch of plan", () => {
    const { result, onTrackEvent } = renderPaywall();
    expect(result.current.subscriptionType).toBe("annual");

    act(() => result.current.handleSubscriptionTypeChange("monthly"));

    expect(result.current.subscriptionType).toBe("monthly");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_subscription_type_changed", {
      type: "monthly",
    });
  });

  it("buys the selected package and resolves purchased", async () => {
    const { result, onTrackEvent, annualOffer } = renderPaywall();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualOffer),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("purchased");
    expect(purchases.purchasePackage).toHaveBeenCalledWith(
      expect.objectContaining({ packageType: PACKAGE_TYPE.ANNUAL }),
    );
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", { type: "annual", is_rescue_offer: false }],
      ["paywall_purchase_success", { type: "annual", is_rescue_offer: false }],
    ]);
    expect(result.current.isPurchasing).toBe(false);
  });

  it("buys the monthly package once the plan is switched", async () => {
    const { result, monthlyOffer } = renderPaywall();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), monthlyOffer),
    );

    act(() => result.current.handleSubscriptionTypeChange("monthly"));
    await act(() => result.current.handlePurchasePackage());

    expect(purchases.purchasePackage).toHaveBeenCalledWith(
      expect.objectContaining({ packageType: PACKAGE_TYPE.MONTHLY }),
    );
  });

  it("resolves failed and tracks it when the store fails", async () => {
    const { result, onTrackEvent } = renderPaywall();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("failed");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_failed", {
      type: "annual",
      is_rescue_offer: false,
    });
  });

  it("resolves cancelled and tracks a cancel, not a failure", async () => {
    const { result, onTrackEvent } = renderPaywall();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("cancelled");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_cancelled", {
      type: "annual",
      is_rescue_offer: false,
    });
    expect(onTrackEvent.mock.calls.map(([name]) => name)).not.toContain("paywall_purchase_failed");
    expect(result.current.isPurchasing).toBe(false);
  });

  it("resolves failed with no store call, event or error while the chosen plan has no offer", async () => {
    const { result, onTrackEvent, onError } = renderPaywall({ monthlyOffer: undefined });
    act(() => result.current.handleSubscriptionTypeChange("monthly"));
    onTrackEvent.mockClear();

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("failed");
    expect(purchases.purchasePackage).not.toHaveBeenCalled();
    expect(onTrackEvent).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it("buys the chosen plan while the other plan has no offer", async () => {
    const { result, monthlyOffer } = renderPaywall({ annualOffer: undefined });
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), monthlyOffer),
    );

    act(() => result.current.handleSubscriptionTypeChange("monthly"));
    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("purchased");
  });

  it("resolves restored and tracks it as the paywall's when the entitlement comes back", async () => {
    const { result, onTrackEvent } = renderPaywall();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await result.current.handleRestorePurchases();
    });

    expect(outcome).toBe("restored");
    expect(onTrackEvent).toHaveBeenCalledWith("restore_purchases_success", { source: "paywall" });
  });

  it("resolves nothingFound when a restore finds nothing", async () => {
    const { result, onTrackEvent } = renderPaywall();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo());

    let outcome;
    await act(async () => {
      outcome = await result.current.handleRestorePurchases();
    });

    expect(outcome).toBe("nothingFound");
    expect(onTrackEvent).toHaveBeenCalledWith("restore_failed", { source: "paywall" });
  });

  it("resolves busy for a second tap and a restore while a purchase runs", async () => {
    const { result, annualOffer } = renderPaywall();
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(purchases.purchasePackage).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const first = result.current.handlePurchasePackage();
      const second = result.current.handlePurchasePackage();
      const restore = result.current.handleRestorePurchases();
      answer.resolve(purchaseResult(customerInfo([entitlement()]), annualOffer));
      outcomes = await Promise.all([first, second, restore]);
    });

    expect(outcomes).toEqual(["purchased", "busy", "busy"]);
    expect(purchases.purchasePackage).toHaveBeenCalledOnce();
    expect(purchases.restorePurchases).not.toHaveBeenCalled();
    expect(result.current.isPurchasing).toBe(false);
  });

  it("resolves a purchase busy while a restore runs", async () => {
    const { result } = renderPaywall();
    const answer = deferred<CustomerInfo>();
    vi.mocked(purchases.restorePurchases).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const restore = result.current.handleRestorePurchases();
      const purchase = result.current.handlePurchasePackage();
      expect(await purchase).toBe("busy");
      answer.resolve(customerInfo());
      outcomes = [await restore, await purchase];
    });

    expect(outcomes).toEqual(["nothingFound", "busy"]);
    expect(purchases.restorePurchases).toHaveBeenCalledOnce();
    expect(purchases.purchasePackage).not.toHaveBeenCalled();
  });

  it("closes and tracks the close", () => {
    const onClose = vi.fn();
    const { result, onTrackEvent } = renderPaywall({ onClose });

    act(() => result.current.handleClosePress());

    expect(onClose).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_close_button_pressed", {
      is_rescue_offer: false,
    });
  });

  it("opens the terms and the privacy link, and tracks each", () => {
    const { result, onTrackEvent } = renderPaywall();

    act(() => result.current.handleTermsPress());
    act(() => result.current.handlePrivacyPress());

    expect(vi.mocked(Linking.openURL).mock.calls).toEqual([
      [legalLinks.termsUrl],
      [legalLinks.privacyUrl],
    ]);
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_terms_pressed", { is_rescue_offer: false });
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_privacy_pressed", {
      is_rescue_offer: false,
    });
  });
});

describe("usePaywall rescue", () => {
  it("buys the rescue package and resolves purchased", async () => {
    const { result, onTrackEvent, rescueOffer } = renderRescue();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), rescueOffer),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("purchased");
    expect(purchases.purchasePackage).toHaveBeenCalledWith(rescueOffer);
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", { type: "rescue", is_rescue_offer: true }],
      ["paywall_purchase_success", { type: "rescue", is_rescue_offer: true }],
    ]);
  });

  it("sells a rescue Lifetime unlock and tracks it as rescue_lifetime", async () => {
    const { result, onTrackEvent, rescueOffer } = renderRescue({
      rescueOffer: rescueLifetimePackage(),
    });
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([lifetimeEntitlement]), rescueOffer),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("purchased");
    expect(purchases.purchasePackage).toHaveBeenCalledWith(rescueOffer);
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", { type: "rescue_lifetime", is_rescue_offer: true }],
      ["paywall_purchase_success", { type: "rescue_lifetime", is_rescue_offer: true }],
    ]);
  });

  it("tracks a cancelled rescue Lifetime unlock as rescue_lifetime", async () => {
    const { result, onTrackEvent } = renderRescue({ rescueOffer: rescueLifetimePackage() });
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_cancelled", {
      type: "rescue_lifetime",
      is_rescue_offer: true,
    });
  });

  it("resolves cancelled and tracks a cancel, not a failure", async () => {
    const { result, onTrackEvent } = renderRescue();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("cancelled");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_cancelled", {
      type: "rescue",
      is_rescue_offer: true,
    });
    expect(onTrackEvent.mock.calls.map(([name]) => name)).not.toContain("paywall_purchase_failed");
  });

  it("resolves failed and tracks it when the store fails", async () => {
    const { result, onTrackEvent } = renderRescue();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("failed");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_failed", {
      type: "rescue",
      is_rescue_offer: true,
    });
  });

  it("resolves failed with no store call or event without a rescue offer", async () => {
    const { result, onTrackEvent } = renderRescue({ rescueOffer: undefined });
    onTrackEvent.mockClear();

    let outcome;
    await act(async () => {
      outcome = await result.current.handlePurchasePackage();
    });

    expect(outcome).toBe("failed");
    expect(purchases.purchasePackage).not.toHaveBeenCalled();
    expect(onTrackEvent).not.toHaveBeenCalled();
  });

  it("tracks a restore as the rescue paywall's", async () => {
    const { result, onTrackEvent } = renderRescue();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await result.current.handleRestorePurchases();
    });

    expect(outcome).toBe("restored");
    expect(onTrackEvent).toHaveBeenCalledWith("restore_purchases_success", {
      source: "rescue_paywall",
    });
  });

  it("resolves busy for a second tap and a restore while a purchase runs", async () => {
    const { result, rescueOffer } = renderRescue();
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(purchases.purchasePackage).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const first = result.current.handlePurchasePackage();
      const second = result.current.handlePurchasePackage();
      const restore = result.current.handleRestorePurchases();
      answer.resolve(purchaseResult(customerInfo([entitlement()]), rescueOffer));
      outcomes = await Promise.all([first, second, restore]);
    });

    expect(outcomes).toEqual(["purchased", "busy", "busy"]);
    expect(purchases.purchasePackage).toHaveBeenCalledOnce();
    expect(purchases.restorePurchases).not.toHaveBeenCalled();
    expect(result.current.isPurchasing).toBe(false);
  });

  it("tracks the legal links as the rescue paywall's", () => {
    const { result, onTrackEvent } = renderRescue();

    act(() => result.current.handleTermsPress());
    act(() => result.current.handlePrivacyPress());

    expect(onTrackEvent).toHaveBeenCalledWith("paywall_terms_pressed", { is_rescue_offer: true });
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_privacy_pressed", { is_rescue_offer: true });
  });

  it("tracks the close as the rescue paywall's", () => {
    const onClose = vi.fn();
    const { result, onTrackEvent } = renderRescue({ onClose });

    act(() => result.current.handleClosePress());

    expect(onClose).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_close_button_pressed", {
      is_rescue_offer: true,
    });
  });
});
