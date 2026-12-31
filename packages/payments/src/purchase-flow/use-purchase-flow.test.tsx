import { act, waitFor } from "@testing-library/react";
import type { CustomerInfo, MakePurchaseResult } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import { usePayments } from "#src/provider/use-payments.ts";
import {
  PURCHASES_ERROR_CODE,
  annualPackage,
  customerInfo,
  entitlement,
  lifetimeEntitlement,
  lifetimePackage,
  monthlyPackage,
  purchaseResult,
  purchasesError,
  rescueLifetimePackage,
  rescuePackage,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";
import { purchases } from "#test/spied-purchases.ts";

import { usePurchaseFlow } from "./use-purchase-flow.ts";

const appBug = new Error("the app's own bug");

/** A callback of the app that throws, once the start-up read has passed it when `afterStartUp`. */
const throwing = (afterStartUp = false) => {
  let calls = 0;

  return () => {
    calls += 1;
    if (afterStartUp && calls === 1) {
      return;
    }
    throw appBug;
  };
};

async function renderFlow(callbacks: NonNullable<ProviderProps["callbacks"]> = {}) {
  const onTrackEvent = vi.fn();
  const onError = vi.fn();
  const rendered = renderInPayments(
    () => ({
      payments: usePayments(),
      flow: usePurchaseFlow<"settings">("settings"),
      other: usePurchaseFlow<"settings">("settings"),
    }),
    { callbacks: { onTrackEvent, onError, ...callbacks } },
  );
  await waitFor(() => expect(rendered.result.current.payments.isCustomerInfoLoaded).toBe(true));
  // The start-up read is not part of what a test asserts.
  onTrackEvent.mockClear();
  onError.mockClear();

  return { ...rendered, onTrackEvent, onError };
}

const eventNames = (onTrackEvent: ReturnType<typeof vi.fn>) =>
  onTrackEvent.mock.calls.map(([name]) => name);

const main = { type: "annual", is_rescue_offer: false };

// Failures the SDK reports.
const FAILURE_CODE_NAMES = [
  "STORE_PROBLEM_ERROR",
  "NETWORK_ERROR",
  "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR",
] as const;

describe("usePurchaseFlow purchase", () => {
  it.each(FAILURE_CODE_NAMES)("resolves failed, never cancelled, on %s", async (name) => {
    const { result, onError } = await renderFlow();
    const failure = purchasesError(PURCHASES_ERROR_CODE[name]);
    vi.mocked(purchases.purchasePackage).mockRejectedValue(failure);

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(annualPackage(), "annual");
    });

    expect(outcome).toBe("failed");
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "purchase" });
  });

  it("resolves purchased, tracks it and reports nothing when the entitlement is active", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    const pack = annualPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), pack),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(pack, "annual");
    });

    expect(outcome).toBe("purchased");
    expect(result.current.payments.isPro).toBe(true);
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", main],
      ["paywall_purchase_success", main],
    ]);
    expect(onError).not.toHaveBeenCalled();
    expect(result.current.flow.pending).toBeNull();
  });

  it("resolves cancelled, tracks the cancel and reports nothing", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(annualPackage(), "annual");
    });

    expect(outcome).toBe("cancelled");
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", main],
      ["paywall_purchase_cancelled", main],
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("resolves failed, tracks it and reports the store's error when the store throws", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    const failure = purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR);
    vi.mocked(purchases.purchasePackage).mockRejectedValue(failure);

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(annualPackage(), "annual");
    });

    expect(outcome).toBe("failed");
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", main],
      ["paywall_purchase_failed", main],
    ]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "purchase" });
  });

  it("resolves failed and reports PURCHASE_NOT_ENTITLED once when the entitlement stays inactive", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    const pack = annualPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(purchaseResult(customerInfo(), pack));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(pack, "annual");
    });

    expect(outcome).toBe("failed");
    expect(result.current.payments.isPro).toBe(false);
    expect(eventNames(onTrackEvent)).toEqual([
      "paywall_purchase_package",
      "paywall_purchase_failed",
    ]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(expect.any(Error), { operation: "purchase" });
    expect(onError.mock.calls[0]?.[0]).toMatchObject({
      message: expect.stringContaining("entitlement"),
    });
  });

  it("feeds the plan to the events", async () => {
    const { result, onTrackEvent } = await renderFlow();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    await act(async () => {
      await result.current.flow.purchase(monthlyPackage(), "monthly");
      await result.current.flow.purchase(annualPackage(), "annual");
      await result.current.flow.purchase(lifetimePackage(), "lifetime");
      await result.current.flow.purchase(rescuePackage(), "rescue");
      await result.current.flow.purchase(rescueLifetimePackage(), "rescue_lifetime");
    });

    expect(onTrackEvent.mock.calls.filter(([name]) => name === "paywall_purchase_package")).toEqual(
      [
        ["paywall_purchase_package", { type: "monthly", is_rescue_offer: false }],
        ["paywall_purchase_package", { type: "annual", is_rescue_offer: false }],
        ["paywall_purchase_package", { type: "lifetime", is_rescue_offer: false }],
        ["paywall_purchase_package", { type: "rescue", is_rescue_offer: true }],
        ["paywall_purchase_package", { type: "rescue_lifetime", is_rescue_offer: true }],
      ],
    );
  });

  it("tracks the start before it asks the store", async () => {
    const { result, onTrackEvent } = await renderFlow();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
    );

    await act(async () => {
      await result.current.flow.purchase(annualPackage(), "annual");
    });

    expect(onTrackEvent.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(purchases.purchasePackage).mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("applies the customer info before it tracks the outcome", async () => {
    const order: string[] = [];
    const { result } = await renderFlow({
      onCustomerInfoUpdated: () => {
        order.push("customerInfoUpdated");
      },
      onTrackEvent: (...[name]) => {
        order.push(name);
      },
    });
    order.length = 0;
    const pack = annualPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), pack),
    );

    await act(async () => {
      await result.current.flow.purchase(pack, "annual");
    });

    expect(order).toEqual([
      "paywall_purchase_package",
      "customerInfoUpdated",
      "paywall_purchase_success",
    ]);
  });
});

describe("usePurchaseFlow with a Lifetime unlock", () => {
  it.each([
    ["lifetime", lifetimePackage, false],
    ["rescue_lifetime", rescueLifetimePackage, true],
  ] as const)(
    "resolves purchased for %s, tracks it and makes the person a lifetime buyer",
    async (plan, pack, isRescueOffer) => {
      const { result, onTrackEvent, onError } = await renderFlow();
      vi.mocked(purchases.purchasePackage).mockResolvedValue(
        purchaseResult(customerInfo([lifetimeEntitlement]), pack()),
      );

      let outcome;
      await act(async () => {
        outcome = await result.current.flow.purchase(pack(), plan);
      });

      expect(outcome).toBe("purchased");
      expect(result.current.payments).toMatchObject({
        isPro: true,
        isLifetime: true,
        isInTrial: false,
        expirationDate: null,
      });
      expect(onTrackEvent.mock.calls).toEqual([
        ["paywall_purchase_package", { type: plan, is_rescue_offer: isRescueOffer }],
        ["paywall_purchase_success", { type: plan, is_rescue_offer: isRescueOffer }],
      ]);
      expect(onError).not.toHaveBeenCalled();
    },
  );

  it("resolves restored when the store brings the Lifetime unlock back", async () => {
    const { result, onTrackEvent } = await renderFlow();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([lifetimeEntitlement]));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("restored");
    expect(result.current.payments).toMatchObject({ isPro: true, isLifetime: true });
    expect(onTrackEvent.mock.calls).toEqual([
      ["restore_purchases", { source: "settings" }],
      ["restore_purchases_success", { source: "settings" }],
    ]);
  });
});

describe("usePurchaseFlow restore", () => {
  it.each(FAILURE_CODE_NAMES)("resolves failed on %s", async (name) => {
    const { result, onError } = await renderFlow();
    const failure = purchasesError(PURCHASES_ERROR_CODE[name]);
    vi.mocked(purchases.restorePurchases).mockRejectedValue(failure);

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("failed");
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "restore" });
  });

  it("resolves restored and tracks it when the entitlement comes back", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("restored");
    expect(result.current.payments.isPro).toBe(true);
    expect(onTrackEvent.mock.calls).toEqual([
      ["restore_purchases", { source: "settings" }],
      ["restore_purchases_success", { source: "settings" }],
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("resolves nothingFound, tracks restore_failed and reports nothing when nothing comes back", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo());

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("nothingFound");
    expect(onTrackEvent.mock.calls).toEqual([
      ["restore_purchases", { source: "settings" }],
      ["restore_failed", { source: "settings" }],
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("resolves failed, tracks restore_failed and reports the store's error when the store throws", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    const failure = purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR);
    vi.mocked(purchases.restorePurchases).mockRejectedValue(failure);

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("failed");
    expect(onTrackEvent.mock.calls).toEqual([
      ["restore_purchases", { source: "settings" }],
      ["restore_failed", { source: "settings" }],
    ]);
    expect(onError).toHaveBeenCalledExactlyOnceWith(failure, { operation: "restore" });
    expect(result.current.flow.pending).toBeNull();
  });
});

describe("usePurchaseFlow in flight", () => {
  it("is pending with the action that runs until the store answers", async () => {
    const { result } = await renderFlow();
    const answer = deferred<CustomerInfo>();
    vi.mocked(purchases.restorePurchases).mockReturnValue(answer.promise);
    expect(result.current.flow.pending).toBeNull();

    let running = Promise.resolve<unknown>(undefined);
    act(() => {
      running = result.current.flow.restore();
    });
    expect(result.current.flow.pending).toBe("restore");
    expect(result.current.other.pending).toBe("restore");

    await act(async () => {
      answer.resolve(customerInfo());
      await running;
    });
    expect(result.current.flow.pending).toBeNull();
  });

  it("makes one store call on a double tap: the second resolves busy and tracks nothing", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    const pack = annualPackage();
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(purchases.purchasePackage).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const first = result.current.flow.purchase(pack, "annual");
      const second = result.current.flow.purchase(pack, "annual");
      answer.resolve(purchaseResult(customerInfo([entitlement()]), pack));
      outcomes = await Promise.all([first, second]);
    });

    expect(outcomes).toEqual(["purchased", "busy"]);
    expect(purchases.purchasePackage).toHaveBeenCalledOnce();
    expect(eventNames(onTrackEvent)).toEqual([
      "paywall_purchase_package",
      "paywall_purchase_success",
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("resolves a restore from a second screen busy while a purchase runs", async () => {
    const { result, onTrackEvent } = await renderFlow();
    const pack = annualPackage();
    const answer = deferred<MakePurchaseResult>();
    vi.mocked(purchases.purchasePackage).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const purchase = result.current.flow.purchase(pack, "annual");
      const restore = result.current.other.restore();
      answer.resolve(purchaseResult(customerInfo([entitlement()]), pack));
      outcomes = await Promise.all([purchase, restore]);
    });

    expect(outcomes).toEqual(["purchased", "busy"]);
    expect(purchases.restorePurchases).not.toHaveBeenCalled();
    expect(eventNames(onTrackEvent)).not.toContain("restore_purchases");
  });

  it("resolves a purchase busy while a restore runs", async () => {
    const { result } = await renderFlow();
    const answer = deferred<CustomerInfo>();
    vi.mocked(purchases.restorePurchases).mockReturnValue(answer.promise);

    let outcomes: unknown[] = [];
    await act(async () => {
      const restore = result.current.flow.restore();
      const purchase = result.current.other.purchase(annualPackage(), "annual");
      answer.resolve(customerInfo());
      outcomes = await Promise.all([restore, purchase]);
    });

    expect(outcomes).toEqual(["nothingFound", "busy"]);
    expect(purchases.purchasePackage).not.toHaveBeenCalled();
  });

  it("resolves a second restore busy with no store call, event or callback", async () => {
    const onCustomerInfoUpdated = vi.fn();
    const { result, onTrackEvent, onError } = await renderFlow({ onCustomerInfoUpdated });
    onCustomerInfoUpdated.mockClear();
    const answer = deferred<CustomerInfo>();
    vi.mocked(purchases.restorePurchases).mockReturnValue(answer.promise);

    let busy: unknown;
    await act(async () => {
      const first = result.current.flow.restore();
      busy = await result.current.other.restore();
      answer.resolve(customerInfo());
      await first;
    });

    expect(busy).toBe("busy");
    expect(purchases.restorePurchases).toHaveBeenCalledOnce();
    expect(eventNames(onTrackEvent)).toEqual(["restore_purchases", "restore_failed"]);
    expect(onCustomerInfoUpdated).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it("takes the next action once the first settles", async () => {
    const { result } = await renderFlow();
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo());

    let outcomes: unknown[] = [];
    await act(async () => {
      outcomes = [await result.current.flow.restore(), await result.current.flow.restore()];
    });

    expect(outcomes).toEqual(["nothingFound", "nothingFound"]);
  });
});

describe("an app callback that throws during the flow", () => {
  it("leaves a purchase as purchased when onCustomerInfoUpdated throws", async () => {
    const { result, onError, onTrackEvent } = await renderFlow({
      onCustomerInfoUpdated: throwing(true),
    });
    const pack = annualPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), pack),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(pack, "annual");
    });

    expect(outcome).toBe("purchased");
    expect(result.current.payments.isPro).toBe(true);
    expect(eventNames(onTrackEvent)).not.toContain("paywall_purchase_failed");
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "customerInfoUpdated" });
  });

  it("leaves a purchase as purchased when onTrackEvent throws", async () => {
    const { result, onError } = await renderFlow({ onTrackEvent: throwing() });
    const pack = annualPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(
      purchaseResult(customerInfo([entitlement()]), pack),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(pack, "annual");
    });

    expect(outcome).toBe("purchased");
    expect(onError.mock.calls.map(([, context]) => context)).toEqual([
      { operation: "trackEvent" },
      { operation: "trackEvent" },
    ]);
  });

  it("leaves a restore as restored when onCustomerInfoUpdated throws", async () => {
    const { result, onError } = await renderFlow({ onCustomerInfoUpdated: throwing(true) });
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("restored");
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "customerInfoUpdated" });
  });

  it("leaves a restore as restored when onTrackEvent throws", async () => {
    const { result, onError } = await renderFlow({ onTrackEvent: throwing() });
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });

    expect(outcome).toBe("restored");
    expect(onError.mock.calls.map(([, context]) => context)).toEqual([
      { operation: "trackEvent" },
      { operation: "trackEvent" },
    ]);
  });

  it("resolves a failure and clears pending when onError itself throws", async () => {
    const { result } = await renderFlow({ onError: throwing() });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(annualPackage(), "annual");
    });

    expect(outcome).toBe("failed");
    expect(result.current.flow.pending).toBeNull();
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });

  it("rethrows an onTrackEvent throw on a later task when the app passed no onError", async () => {
    const onTrackEvent = throwing();
    const rendered = renderInPayments(() => usePurchaseFlow<"settings">("settings"), {
      callbacks: { onTrackEvent },
    });
    await waitFor(() => expect(purchases.getCustomerInfo).toHaveBeenCalled());
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let outcome;
    await act(async () => {
      outcome = await rendered.result.current.restore();
    });

    expect(outcome).toBe("restored");
    expect(() => vi.runOnlyPendingTimers()).toThrow(appBug);
  });
});

/**
 * A person who asked to buy the Lifetime unlock, on the day `lifetimeEntitlement` is bought: the
 * purchase waits for approval.
 */
async function renderAwaitingApproval(callbacks: NonNullable<ProviderProps["callbacks"]> = {}) {
  vi.useFakeTimers({ toFake: ["Date"], now: lifetimeEntitlement.latestPurchaseDateMillis });
  const rendered = await renderFlow(callbacks);
  vi.mocked(purchases.purchasePackage).mockRejectedValueOnce(
    purchasesError(PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR),
  );
  await act(async () => {
    await rendered.result.current.flow.purchase(lifetimePackage(), "lifetime");
  });

  return rendered;
}

describe("usePurchaseFlow purchase awaiting approval (Ask to Buy)", () => {
  it("resolves pending, tracks it and reports nothing", async () => {
    const { result, onTrackEvent, onError } = await renderFlow();
    vi.mocked(purchases.purchasePackage).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR),
    );

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(lifetimePackage(), "lifetime");
    });

    const lifetime = { type: "lifetime", is_rescue_offer: false };
    expect(outcome).toBe("pending");
    expect(result.current.payments.isPro).toBe(false);
    expect(onTrackEvent.mock.calls).toEqual([
      ["paywall_purchase_package", lifetime],
      ["paywall_purchase_pending", lifetime],
    ]);
    expect(onError).not.toHaveBeenCalled();
  });

  it("calls onPurchaseApproved once, when the approved purchase arrives", async () => {
    const onPurchaseApproved = vi.fn();
    const { result } = await renderAwaitingApproval({ onPurchaseApproved });

    act(() => {
      purchases.emitCustomerInfo(customerInfo());
    });
    expect(onPurchaseApproved).not.toHaveBeenCalled();

    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });
    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });

    expect(result.current.payments.isPro).toBe(true);
    expect(onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("still calls onPurchaseApproved for an approval that comes after a restore found nothing", async () => {
    const onPurchaseApproved = vi.fn();
    const { result } = await renderAwaitingApproval({ onPurchaseApproved });
    vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo());

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.restore();
    });
    expect(outcome).toBe("nothingFound");
    expect(onPurchaseApproved).not.toHaveBeenCalled();

    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });

    expect(result.current.payments.isPro).toBe(true);
    expect(onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it("still calls onPurchaseApproved for an approval that comes after another purchase did not grant the entitlement", async () => {
    const onPurchaseApproved = vi.fn();
    const { result } = await renderAwaitingApproval({ onPurchaseApproved });
    const pack = monthlyPackage();
    vi.mocked(purchases.purchasePackage).mockResolvedValue(purchaseResult(customerInfo(), pack));

    let outcome;
    await act(async () => {
      outcome = await result.current.flow.purchase(pack, "monthly");
    });
    expect(outcome).toBe("failed");
    expect(onPurchaseApproved).not.toHaveBeenCalled();

    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });

    expect(onPurchaseApproved).toHaveBeenCalledOnce();
  });

  it.each(["restore", "purchase"] as const)(
    "never calls onPurchaseApproved for the entitlement a %s of another plan grants",
    async (action) => {
      const onPurchaseApproved = vi.fn();
      const { result } = await renderAwaitingApproval({ onPurchaseApproved });
      const pack = annualPackage();
      const granted = customerInfo([entitlement()]);
      vi.mocked(purchases.restorePurchases).mockResolvedValue(granted);
      vi.mocked(purchases.purchasePackage).mockResolvedValue(purchaseResult(granted, pack));

      await act(async () => {
        const { restore, purchase } = result.current.flow;
        await (action === "restore" ? restore() : purchase(pack, "annual"));
      });
      act(() => {
        purchases.emitCustomerInfo(granted);
      });

      expect(result.current.payments.isPro).toBe(true);
      expect(onPurchaseApproved).not.toHaveBeenCalled();
    },
  );

  it("never calls onPurchaseApproved for an entitlement no pending purchase waited for", async () => {
    const onPurchaseApproved = vi.fn();
    await renderFlow({ onPurchaseApproved });

    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });

    expect(onPurchaseApproved).not.toHaveBeenCalled();
  });

  it("reports a throw from onPurchaseApproved as purchaseApproved, and keeps the entitlement", async () => {
    const { result, onError } = await renderAwaitingApproval({
      onPurchaseApproved: throwing(),
    });

    act(() => {
      purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement]));
    });

    expect(result.current.payments.isPro).toBe(true);
    expect(onError).toHaveBeenCalledExactlyOnceWith(appBug, { operation: "purchaseApproved" });
  });
});
