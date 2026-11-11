import { act, renderHook, waitFor } from "@testing-library/react";
import Purchases, { PURCHASES_ERROR_CODE } from "react-native-purchases";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { useOfferings } from "#src/hooks/use-offerings.ts";
import { usePaywall } from "#src/hooks/use-paywall.ts";
import { useRestore } from "#src/hooks/use-restore.ts";
import { usePayments } from "#src/provider/use-payments.ts";
import {
  annualPackage,
  customerInfo,
  emitCustomerInfo,
  entitlement,
  monthlyPackage,
  purchaseResult,
  purchasesError,
} from "#src/testing/index.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";

type Callbacks = NonNullable<ProviderProps["callbacks"]>;
type PaywallCallbacks = {
  onPurchaseSuccess?: () => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
};

const appBug = new Error("the app's own bug");

/** A callback of the app that throws, once the start-up read has passed it when `afterStartUp`. */
const throwing = (afterStartUp = false): (() => never) | (() => void) => {
  let calls = 0;

  return () => {
    calls += 1;
    if (afterStartUp && calls === 1) {
      return;
    }
    throw appBug;
  };
};

async function renderPaywall(callbacks: Callbacks, paywall: PaywallCallbacks = {}) {
  const rendered = renderInPayments(
    () => ({
      payments: usePayments(),
      paywall: usePaywall({
        variant: "main",
        annualOffer: annualPackage(),
        monthlyOffer: monthlyPackage(),
        ...paywall,
      }),
    }),
    { callbacks },
  );
  await waitFor(() => expect(rendered.result.current.payments.isCustomerInfoLoaded).toBe(true));

  return rendered;
}

async function renderRestore(callbacks: Callbacks, restore: PaywallCallbacks = {}) {
  const rendered = renderInPayments(
    () => ({
      payments: usePayments(),
      restore: useRestore<"settings">({ source: "settings", ...restore }),
    }),
    { callbacks },
  );
  await waitFor(() => expect(rendered.result.current.payments.isCustomerInfoLoaded).toBe(true));

  return rendered;
}

const operationsOf = (onError: ReturnType<typeof vi.fn>) =>
  onError.mock.calls.map(([, context]) => context);

afterEach(() => {
  vi.useRealTimers();
});

describe("an app callback that throws during a purchase", () => {
  it("reads as the store's success when onCustomerInfoUpdated throws", async () => {
    const onError = vi.fn();
    const onTrackEvent = vi.fn();
    const onPurchaseSuccess = vi.fn();
    const onPurchaseFailed = vi.fn();
    const { result } = await renderPaywall(
      { onError, onTrackEvent, onCustomerInfoUpdated: throwing(true) },
      { onPurchaseSuccess, onPurchaseFailed },
    );
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
    expect(onPurchaseFailed).not.toHaveBeenCalled();
    expect(onTrackEvent.mock.calls.map(([name]) => name)).not.toContain("paywall_purchase_failed");
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "customerInfoUpdated" });
  });

  it("still tracks and calls onPurchaseSuccess when onTrackEvent throws", async () => {
    const onError = vi.fn();
    const onPurchaseSuccess = vi.fn();
    const { result } = await renderPaywall(
      { onError, onTrackEvent: throwing() },
      { onPurchaseSuccess },
    );
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
    expect(operationsOf(onError)).toEqual([
      { operation: "trackEvent" },
      { operation: "trackEvent" },
    ]);
  });

  it("settles a purchase when onPurchaseSuccess throws, and reports it as purchaseSuccess", async () => {
    const onError = vi.fn();
    const { result } = await renderPaywall({ onError }, { onPurchaseSuccess: throwing() });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(result.current.paywall.isPurchasing).toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "purchaseSuccess" });
  });

  it("settles a failed purchase when onPurchaseFailed throws, and reports it as purchaseFailed", async () => {
    const onError = vi.fn();
    const storeFailure = purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR);
    const { result } = await renderPaywall({ onError }, { onPurchaseFailed: throwing() });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(storeFailure);

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.paywall.isPurchasing).toBe(false);
    expect(operationsOf(onError)).toEqual([
      { operation: "purchase" },
      { operation: "purchaseFailed" },
    ]);
  });

  it("reports a purchase failure and returns false when onError itself throws", async () => {
    const { result } = await renderPaywall({ onError: throwing() });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    let purchased: boolean | undefined;
    await act(async () => {
      purchased = await result.current.payments.purchasePackage(annualPackage());
    });

    expect(purchased).toBe(false);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });
});

describe("an app callback that throws during a restore", () => {
  it("returns true when onCustomerInfoUpdated throws and the store found the purchase", async () => {
    const onError = vi.fn();
    const { result } = await renderRestore({ onError, onCustomerInfoUpdated: throwing(true) });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let isRestored: boolean | undefined;
    await act(async () => {
      isRestored = await result.current.restore.restore();
    });

    expect(isRestored).toBe(true);
    expect(result.current.payments.isPro).toBe(true);
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "customerInfoUpdated" });
  });

  it("returns true when onTrackEvent throws", async () => {
    const onError = vi.fn();
    const { result } = await renderRestore({ onError, onTrackEvent: throwing() });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let isRestored: boolean | undefined;
    await act(async () => {
      isRestored = await result.current.restore.restore();
    });

    expect(isRestored).toBe(true);
    expect(operationsOf(onError)).toEqual([
      { operation: "trackEvent" },
      { operation: "trackEvent" },
    ]);
  });

  it("returns true when onRestoreSuccess throws, and reports it as restoreSuccess", async () => {
    const onError = vi.fn();
    const { result } = await renderRestore({ onError }, { onRestoreSuccess: throwing() });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let isRestored: boolean | undefined;
    await act(async () => {
      isRestored = await result.current.restore.restore();
    });

    expect(isRestored).toBe(true);
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "restoreSuccess" });
  });

  it("returns false when onRestoreFailed throws, and reports it as restoreFailed", async () => {
    const onError = vi.fn();
    const { result } = await renderRestore({ onError }, { onRestoreFailed: throwing() });
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo());

    let isRestored: boolean | undefined;
    await act(async () => {
      isRestored = await result.current.restore.restore();
    });

    expect(isRestored).toBe(false);
    expect(result.current.restore.isRestoring).toBe(false);
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "restoreFailed" });
  });
});

describe("an app callback that throws at start-up and in the SDK listener", () => {
  it("reports no customerInfo failure when onCustomerInfoUpdated throws on the start-up read", async () => {
    const onError = vi.fn();
    const { result } = renderInPayments(() => usePayments(), {
      callbacks: { onError, onCustomerInfoUpdated: throwing() },
    });

    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));

    expect(result.current.customerInfoError).toBeNull();
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "customerInfoUpdated" });
  });

  it("keeps the SDK listener alive when onCustomerInfoUpdated throws", async () => {
    const onError = vi.fn();
    const { result } = await renderPaywall({ onError, onCustomerInfoUpdated: throwing(true) });

    act(() => emitCustomerInfo(customerInfo([entitlement()])));
    expect(result.current.payments.isPro).toBe(true);

    act(() => emitCustomerInfo(customerInfo()));
    expect(result.current.payments.isPro).toBe(false);
    expect(operationsOf(onError)).toEqual([
      { operation: "customerInfoUpdated" },
      { operation: "customerInfoUpdated" },
    ]);
  });

  it("rethrows a throw from onError on a later task, not into the SDK listener", async () => {
    const { result } = await renderPaywall({
      onError: throwing(),
      onCustomerInfoUpdated: throwing(true),
    });
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    expect(() => act(() => emitCustomerInfo(customerInfo([entitlement()])))).not.toThrow();
    expect(result.current.payments.isPro).toBe(true);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });
});

describe("an app callback that throws when the app passed no onError", () => {
  it("rethrows a throw from onCustomerInfoUpdated on a later task and keeps the purchase", async () => {
    const onPurchaseSuccess = vi.fn();
    const { result } = await renderPaywall(
      { onCustomerInfoUpdated: throwing(true) },
      { onPurchaseSuccess },
    );
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(onPurchaseSuccess).toHaveBeenCalledOnce();
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("rethrows a throw from onTrackEvent on a later task", async () => {
    const { result } = await renderPaywall({ onTrackEvent: throwing() });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("rethrows a throw from onPurchaseSuccess on a later task", async () => {
    const { result } = await renderPaywall({}, { onPurchaseSuccess: throwing() });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(Purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.paywall.isPurchasing).toBe(false);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("drops a store failure nobody asked to hear about", async () => {
    const { result } = await renderPaywall({});
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(Purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
  });
});

describe("a hook used outside PaymentsProvider", () => {
  const hooks: [string, () => void][] = [
    ["useOfferings", () => void useOfferings()],
    ["useRestore", () => void useRestore<"settings">({ source: "settings" })],
    ["usePaywall", () => void usePaywall({ variant: "rescue" })],
  ];

  it.each(hooks)("names %s in its error", (name, hook) => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(hook)).toThrow(`${name} must be used within a PaymentsProvider`);
  });
});
