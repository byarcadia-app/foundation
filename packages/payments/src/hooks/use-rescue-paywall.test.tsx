import { act } from "@testing-library/react";
import Purchases, { PURCHASES_ERROR_CODE } from "react-native-purchases";
import type { MakePurchaseResult } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  customerInfo,
  entitlement,
  purchaseResult,
  purchasesError,
  rescuePackage,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments } from "#test/render.tsx";

import { useRescuePaywall } from "./use-rescue-paywall.ts";

type Options = Parameters<typeof useRescuePaywall>[0];

function renderRescue(options: Partial<Options> = {}) {
  const onTrackEvent = vi.fn();
  const rescueOffer = rescuePackage();
  const rendered = renderInPayments(() => useRescuePaywall({ rescueOffer, ...options }), {
    callbacks: { onTrackEvent },
  });

  return { ...rendered, onTrackEvent, rescueOffer };
}

describe("useRescuePaywall", () => {
  it("buys the rescue package and reports the success", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result, onTrackEvent, rescueOffer } = renderRescue({ onPurchaseSuccess });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), rescueOffer),
    );

    await act(() => result.current.handlePurchasePackage());

    expect(Purchases.purchasePackage).toHaveBeenCalledWith(rescueOffer);
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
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
