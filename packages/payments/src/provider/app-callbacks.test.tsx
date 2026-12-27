import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { useOfferings } from "#src/offerings/use-offerings.ts";
import { usePaywall } from "#src/paywall/use-paywall.ts";
import { usePurchaseFlow } from "#src/purchase-flow/use-purchase-flow.ts";
import {
  PURCHASES_ERROR_CODE,
  annualPackage,
  customerInfo,
  entitlement,
  monthlyPackage,
  purchaseResult,
  purchasesError,
} from "#src/testing/index.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";
import { purchases } from "#test/spied-purchases.ts";

import { usePayments } from "./use-payments.ts";

type Callbacks = NonNullable<ProviderProps["callbacks"]>;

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

async function renderPaywall(callbacks: Callbacks) {
  const rendered = renderInPayments(
    () => ({
      payments: usePayments(),
      paywall: usePaywall({
        variant: "main",
        annualOffer: annualPackage(),
        monthlyOffer: monthlyPackage(),
        termsUrl: "https://example.com/terms",
        privacyUrl: "https://example.com/privacy",
      }),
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

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));
    expect(result.current.payments.isPro).toBe(true);

    act(() => purchases.emitCustomerInfo(customerInfo()));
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

    expect(() =>
      act(() => purchases.emitCustomerInfo(customerInfo([entitlement()]))),
    ).not.toThrow();
    expect(result.current.payments.isPro).toBe(true);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });
});

describe("an app callback that throws when the app passed no onError", () => {
  it("rethrows a throw from onCustomerInfoUpdated on a later task and keeps the purchase", async () => {
    const { result } = await renderPaywall({ onCustomerInfoUpdated: throwing(true) });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.paywall.handlePurchasePackage();
    });

    expect(outcome).toBe("purchased");
    expect(result.current.payments.isPro).toBe(true);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("rethrows a throw from onTrackEvent on a later task", async () => {
    const { result } = await renderPaywall({ onTrackEvent: throwing() });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), annualPackage()),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(result.current.payments.isPro).toBe(true);
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("drops a store failure nobody asked to hear about", async () => {
    const { result } = await renderPaywall({});
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    await act(() => result.current.paywall.handlePurchasePackage());

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
  });
});

describe("a hook used outside PaymentsProvider", () => {
  const hooks: [string, () => void][] = [
    ["useOfferings", () => void useOfferings()],
    ["usePurchaseFlow", () => void usePurchaseFlow<"settings">("settings")],
    ["usePaywall", () => void usePaywall({ variant: "rescue", termsUrl: "", privacyUrl: "" })],
  ];

  it.each(hooks)("names %s in its error", (name, hook) => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => renderHook(hook)).toThrow(`${name} must be used within a PaymentsProvider`);
  });
});
