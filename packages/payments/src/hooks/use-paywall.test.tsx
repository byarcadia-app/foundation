import { act } from "@testing-library/react";
import { Linking } from "react-native";
import Purchases, { PACKAGE_TYPE, PURCHASES_ERROR_CODE } from "react-native-purchases";
import type { CustomerInfo, MakePurchaseResult } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  annualPackage,
  customerInfo,
  entitlement,
  monthlyPackage,
  purchaseResult,
  purchasesError,
  rescuePackage,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments } from "#test/render.tsx";

import { usePaywall, type MainPaywallOptions, type RescuePaywallOptions } from "./use-paywall.ts";

type MainOptions = Omit<MainPaywallOptions, "variant">;
type RescueOptions = Omit<RescuePaywallOptions, "variant">;

function renderPaywall(options: Partial<MainOptions> = {}) {
  const onTrackEvent = vi.fn();
  const annualOffer = annualPackage();
  const monthlyOffer = monthlyPackage();
  const rendered = renderInPayments(
    () => usePaywall({ variant: "main", annualOffer, monthlyOffer, ...options }),
    { callbacks: { onTrackEvent } },
  );

  return { ...rendered, onTrackEvent, annualOffer, monthlyOffer };
}

function renderRescue(options: Partial<RescueOptions> = {}) {
  const onTrackEvent = vi.fn();
  const rescueOffer = rescuePackage();
  const rendered = renderInPayments(
    () => usePaywall({ variant: "rescue", rescueOffer, ...options }),
    {
      callbacks: { onTrackEvent },
    },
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

  it("buys the selected package and reports the success", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result, onTrackEvent, annualOffer } = renderPaywall({ onPurchaseSuccess });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualOffer),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(Purchases.purchasePackage).toHaveBeenCalledWith(
      expect.objectContaining({ packageType: PACKAGE_TYPE.ANNUAL }),
    );
    expect(onPurchaseSuccess).toHaveBeenCalledWith("annual");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_package", {
      type: "annual",
      is_rescue_offer: false,
    });
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_success", {
      type: "annual",
      is_rescue_offer: false,
    });
    expect(result.current.isPurchasing).toBe(false);
  });

  it("calls onPurchaseFailed when the store fails", async () => {
    const onPurchaseFailed = vi.fn();
    const { result, onTrackEvent } = renderPaywall({ onPurchaseFailed });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(onPurchaseFailed).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_failed", {
      type: "annual",
      is_rescue_offer: false,
    });
  });

  it("tracks a cancelled purchase as a cancel, not a failure", async () => {
    const onPurchaseFailed = vi.fn();
    const { result, onTrackEvent } = renderPaywall({ onPurchaseFailed });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(onPurchaseFailed).not.toHaveBeenCalled();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_cancelled", {
      type: "annual",
      is_rescue_offer: false,
    });
    expect(onTrackEvent.mock.calls.map(([name]) => name)).not.toContain("paywall_purchase_failed");
    expect(result.current.isPurchasing).toBe(false);
  });

  it("buys nothing while an offer is missing", async () => {
    const { result } = renderPaywall({ monthlyOffer: undefined });

    await act(() => result.current.handlePurchasePackage());

    expect(Purchases.purchasePackage).not.toHaveBeenCalled();
  });

  it("reports a restore that brings the entitlement back", async () => {
    const onRestoreSuccess = vi.fn();
    const { result, onTrackEvent } = renderPaywall({ onRestoreSuccess });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    await act(() => result.current.handleRestorePurchases());

    expect(onRestoreSuccess).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("restore_purchases_success", { source: "paywall" });
  });

  it("reports a restore that finds nothing", async () => {
    const onRestoreFailed = vi.fn();
    const { result, onTrackEvent } = renderPaywall({ onRestoreFailed });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo());

    await act(() => result.current.handleRestorePurchases());

    expect(onRestoreFailed).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("restore_failed", { source: "paywall" });
  });

  it("starts nothing else while a purchase runs", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result, annualOffer } = renderPaywall({ onPurchaseSuccess });
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(Purchases.purchasePackage).mockReturnValue(answer.promise);

    await act(async () => {
      const first = result.current.handlePurchasePackage();
      const second = result.current.handlePurchasePackage();
      const restore = result.current.handleRestorePurchases();
      answer.resolve(purchaseResult(customerInfo([entitlement()]), annualOffer));
      await Promise.all([first, second, restore]);
    });

    expect(Purchases.purchasePackage).toHaveBeenCalledOnce();
    expect(Purchases.restorePurchases).not.toHaveBeenCalled();
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
    expect(result.current.isPurchasing).toBe(false);
  });

  it("starts no purchase while a restore runs", async () => {
    const { result } = renderPaywall();
    const answer = deferred<CustomerInfo>();
    vi.mocked(Purchases.restorePurchases).mockReturnValue(answer.promise);

    await act(async () => {
      const restore = result.current.handleRestorePurchases();
      const purchase = result.current.handlePurchasePackage();
      answer.resolve(customerInfo());
      await Promise.all([restore, purchase]);
    });

    expect(Purchases.restorePurchases).toHaveBeenCalledOnce();
    expect(Purchases.purchasePackage).not.toHaveBeenCalled();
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

  it("opens the terms and privacy links it is given, and nothing without them", () => {
    const { result, onTrackEvent } = renderPaywall({ termsUrl: "https://example.com/terms" });

    act(() => result.current.handleTermsPress());
    act(() => result.current.handlePrivacyPress());

    expect(Linking.openURL).toHaveBeenCalledOnce();
    expect(Linking.openURL).toHaveBeenCalledWith("https://example.com/terms");
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_terms_pressed", { is_rescue_offer: false });
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_privacy_pressed", {
      is_rescue_offer: false,
    });
  });
});

describe("usePaywall rescue", () => {
  it("buys the rescue package and reports the success", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result, onTrackEvent, rescueOffer } = renderRescue({ onPurchaseSuccess });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), rescueOffer),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(Purchases.purchasePackage).toHaveBeenCalledWith(rescueOffer);
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
    expect(onPurchaseSuccess).toHaveBeenCalledWith();
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", { type: "rescue", is_rescue_offer: true }],
      ["paywall_purchase_success", { type: "rescue", is_rescue_offer: true }],
    ]);
  });

  it("tracks a cancelled purchase as a cancel, not a failure", async () => {
    const onPurchaseFailed = vi.fn();
    const { result, onTrackEvent } = renderRescue({ onPurchaseFailed });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(onPurchaseFailed).not.toHaveBeenCalled();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_cancelled", {
      type: "rescue",
      is_rescue_offer: true,
    });
    expect(onTrackEvent.mock.calls.map(([name]) => name)).not.toContain("paywall_purchase_failed");
  });

  it("calls onPurchaseFailed when the store fails", async () => {
    const onPurchaseFailed = vi.fn();
    const { result, onTrackEvent } = renderRescue({ onPurchaseFailed });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(onPurchaseFailed).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("paywall_purchase_failed", {
      type: "rescue",
      is_rescue_offer: true,
    });
  });

  it("buys nothing without a rescue offer", async () => {
    const { result } = renderRescue({ rescueOffer: undefined });

    await act(() => result.current.handlePurchasePackage());

    expect(Purchases.purchasePackage).not.toHaveBeenCalled();
  });

  it("tracks a restore as the rescue paywall's", async () => {
    const onRestoreSuccess = vi.fn();
    const { result, onTrackEvent } = renderRescue({ onRestoreSuccess });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    await act(() => result.current.handleRestorePurchases());

    expect(onRestoreSuccess).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenCalledWith("restore_purchases_success", {
      source: "rescue_paywall",
    });
  });

  it("starts nothing else while a purchase runs", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result, rescueOffer } = renderRescue({ onPurchaseSuccess });
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(Purchases.purchasePackage).mockReturnValue(answer.promise);

    await act(async () => {
      const first = result.current.handlePurchasePackage();
      const second = result.current.handlePurchasePackage();
      const restore = result.current.handleRestorePurchases();
      answer.resolve(purchaseResult(customerInfo([entitlement()]), rescueOffer));
      await Promise.all([first, second, restore]);
    });

    expect(Purchases.purchasePackage).toHaveBeenCalledOnce();
    expect(Purchases.restorePurchases).not.toHaveBeenCalled();
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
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
