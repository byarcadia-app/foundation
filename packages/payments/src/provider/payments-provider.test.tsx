import { act, render, waitFor } from "@testing-library/react";
import Purchases, { PURCHASES_ERROR_CODE } from "react-native-purchases";
import type { CustomerInfo } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  annualPackage,
  customerInfo,
  emitCustomerInfo,
  entitlement,
  listenerCount,
  purchaseResult,
  purchasesError,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";

import { PaymentsProvider } from "./payments-provider.tsx";
import { usePayments } from "./use-payments.ts";

async function renderReady(props: ProviderProps = {}) {
  const rendered = renderInPayments(() => usePayments(), props);
  await waitFor(() => expect(rendered.result.current.isReady).toBe(true));

  return rendered;
}

// Failures the SDK reports.
const FAILURE_CODE_NAMES = [
  "STORE_PROBLEM_ERROR",
  "NETWORK_ERROR",
  "PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR",
] as const;

/** A trial the person has cancelled: Pro until it ends, then nothing. */
const cancelledTrial = () => customerInfo([entitlement({ periodType: "TRIAL", willRenew: false })]);

describe("PaymentsProvider", () => {
  it("leaves configuring RevenueCat to the app", async () => {
    await renderReady();

    expect(Purchases.configure).not.toHaveBeenCalled();
    expect(Purchases.setLogLevel).not.toHaveBeenCalled();
  });

  it("hands usePayments the entitlement and the store actions, not its own plumbing", async () => {
    const { result } = await renderReady({
      callbacks: { onError: vi.fn(), onTrackEvent: vi.fn() },
    });

    expect(Object.keys(result.current).sort()).toEqual([
      "customerInfoError",
      "expirationDate",
      "initError",
      "isCustomerInfoLoaded",
      "isInTrial",
      "isPro",
      "isReady",
      "managementURL",
      "purchasePackage",
      "restorePurchases",
      "willRenew",
    ]);
  });

  it("renders its consumers again only when customer info changes something", async () => {
    let renders = 0;
    const { result } = renderInPayments(() => {
      renders += 1;

      return usePayments();
    });
    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));

    act(() => emitCustomerInfo(customerInfo([entitlement()])));
    expect(result.current.isPro).toBe(true);
    const rendersAfterChange = renders;

    act(() => emitCustomerInfo(customerInfo([entitlement()])));

    expect(renders).toBe(rendersAfterChange);
  });

  it("reads customer info only once the app has configured RevenueCat", async () => {
    const check = deferred<boolean>();
    vi.mocked(Purchases.isConfigured).mockReturnValue(check.promise);
    const { result } = renderInPayments(() => usePayments());

    await act(async () => {});
    expect(result.current.isReady).toBe(false);
    expect(Purchases.getCustomerInfo).not.toHaveBeenCalled();

    await act(async () => check.resolve(true));

    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));
    expect(result.current.isReady).toBe(true);
  });

  it("reports INIT_FAILED and stays not ready when rendered before the app configured RevenueCat", async () => {
    const onError = vi.fn();
    vi.mocked(Purchases.isConfigured).mockResolvedValue(false);

    const { result } = renderInPayments(() => usePayments(), { callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "INIT_FAILED" })),
    );
    expect(result.current.isReady).toBe(false);
    expect(result.current.initError).toMatchObject({ code: "INIT_FAILED" });
    expect(Purchases.getCustomerInfo).not.toHaveBeenCalled();
    expect(listenerCount()).toBe(0);
  });

  it("reports INIT_FAILED with the cause when the configuration check throws", async () => {
    const onError = vi.fn();
    const failure = new Error("native module missing");
    vi.mocked(Purchases.isConfigured).mockRejectedValue(failure);

    const { result } = renderInPayments(() => usePayments(), { callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "INIT_FAILED", cause: failure }),
      ),
    );
    expect(result.current.isReady).toBe(false);
    expect(result.current.initError).toMatchObject({ code: "INIT_FAILED", cause: failure });
  });

  it("makes a person Pro when their customer info carries the entitlement", async () => {
    const { result } = await renderReady();

    act(() => emitCustomerInfo(customerInfo([entitlement()], "https://apps.apple.com/account")));

    expect(result.current).toMatchObject({
      isPro: true,
      isInTrial: false,
      managementURL: "https://apps.apple.com/account",
    });
  });

  // The period types the SDK reports: only a trial reads as one.
  it.each([
    ["NORMAL", false],
    ["INTRO", false],
    ["PREPAID", false],
    ["TRIAL", true],
  ] as const)(
    "makes a person Pro on period type %s, in a trial: %s",
    async (periodType, isInTrial) => {
      const { result } = await renderReady();

      act(() => emitCustomerInfo(customerInfo([entitlement({ periodType })])));

      expect(result.current).toMatchObject({ isPro: true, isInTrial });
    },
  );

  it("ignores an active entitlement under another name", async () => {
    const { result } = await renderReady();

    act(() => emitCustomerInfo(customerInfo([entitlement({ identifier: "Legacy" })])));

    expect(result.current.isPro).toBe(false);
  });

  it("hands onCustomerInfoUpdated the customer info and the derived state", async () => {
    const onCustomerInfoUpdated = vi.fn();
    await renderReady({ callbacks: { onCustomerInfoUpdated } });
    const info = customerInfo([entitlement({ periodType: "TRIAL" })]);

    act(() => emitCustomerInfo(info));

    expect(onCustomerInfoUpdated).toHaveBeenCalledWith(info, {
      isPro: true,
      isInTrial: true,
      expirationDate: "2026-10-01T10:00:00.000Z",
    });
  });

  it("exposes when the entitlement ends, and nothing without one", async () => {
    const { result } = await renderReady();

    act(() =>
      emitCustomerInfo(
        customerInfo([
          entitlement({ periodType: "TRIAL", expirationDate: "2026-09-08T10:00:00Z" }),
        ]),
      ),
    );
    expect(result.current.expirationDate).toBe("2026-09-08T10:00:00Z");

    act(() => emitCustomerInfo(customerInfo()));
    expect(result.current.expirationDate).toBeNull();
  });

  it("exposes whether the entitlement renews, and null without one", async () => {
    const { result } = await renderReady();
    expect(result.current.willRenew).toBeNull();

    act(() => emitCustomerInfo(customerInfo([entitlement({ willRenew: false })])));
    expect(result.current.willRenew).toBe(false);

    act(() => emitCustomerInfo(customerInfo([entitlement({ willRenew: true })])));
    expect(result.current.willRenew).toBe(true);

    act(() => emitCustomerInfo(customerInfo()));
    expect(result.current.willRenew).toBeNull();
  });

  describe("devOverride", () => {
    it("stands in for the store's entitlement in a development build", async () => {
      vi.mocked(Purchases.getCustomerInfo).mockResolvedValue(customerInfo());
      const { result } = renderInPayments(() => usePayments(), { devOverride: true });

      expect(result.current).toMatchObject({ isPro: true, isCustomerInfoLoaded: true });

      await waitFor(() => expect(Purchases.getCustomerInfo).toHaveBeenCalled());
      act(() => emitCustomerInfo(cancelledTrial()));

      expect(result.current).toMatchObject({
        isPro: true,
        isInTrial: false,
        expirationDate: null,
        willRenew: null,
      });
    });

    it("takes Pro away in a development build when false", async () => {
      const onCustomerInfoUpdated = vi.fn();
      vi.mocked(Purchases.getCustomerInfo).mockResolvedValue(cancelledTrial());
      const { result } = renderInPayments(() => usePayments(), {
        devOverride: false,
        callbacks: { onCustomerInfoUpdated },
      });

      await waitFor(() => expect(onCustomerInfoUpdated).toHaveBeenCalled());

      expect(result.current).toMatchObject({ isPro: false, isInTrial: false });
    });

    it("is ignored in a Release build", async () => {
      vi.stubGlobal("__DEV__", false);
      vi.mocked(Purchases.getCustomerInfo).mockResolvedValue(cancelledTrial());
      const { result } = renderInPayments(() => usePayments(), { devOverride: false });

      await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));

      expect(result.current).toMatchObject({ isPro: true, isInTrial: true, willRenew: false });
    });
  });

  it("removes its customer info listener on unmount", async () => {
    const { unmount } = await renderReady();
    expect(listenerCount()).toBe(1);

    unmount();

    expect(listenerCount()).toBe(0);
  });

  it("reads customer info right after configuring, before the SDK reports any", async () => {
    vi.mocked(Purchases.getCustomerInfo).mockResolvedValue(customerInfo([entitlement()]));

    const { result } = renderInPayments(() => usePayments());
    expect(result.current.isCustomerInfoLoaded).toBe(false);

    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));
    expect(result.current.isPro).toBe(true);
  });

  it("drops the start-up read when the SDK reported newer customer info first", async () => {
    const startUpRead = deferred<CustomerInfo>();
    vi.mocked(Purchases.getCustomerInfo).mockReturnValue(startUpRead.promise);
    const { result } = await renderReady();

    act(() => emitCustomerInfo(customerInfo([entitlement()])));
    await act(async () => startUpRead.resolve(customerInfo()));

    expect(result.current.isPro).toBe(true);
  });

  it("reports CUSTOMER_INFO_FAILED and waits for the SDK when the start-up read fails", async () => {
    const onError = vi.fn();
    vi.mocked(Purchases.getCustomerInfo).mockRejectedValue(new Error("offline"));
    const { result } = await renderReady({ callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "CUSTOMER_INFO_FAILED" }),
      ),
    );
    expect(result.current.isCustomerInfoLoaded).toBe(false);

    act(() => emitCustomerInfo(customerInfo()));

    expect(result.current.isCustomerInfoLoaded).toBe(true);
  });

  it("exposes a failed start-up read until customer info arrives", async () => {
    const failure = new Error("offline");
    vi.mocked(Purchases.getCustomerInfo).mockRejectedValue(failure);
    const { result } = await renderReady();

    await waitFor(() =>
      expect(result.current.customerInfoError).toMatchObject({
        code: "CUSTOMER_INFO_FAILED",
        cause: failure,
      }),
    );

    act(() => emitCustomerInfo(customerInfo()));

    expect(result.current.customerInfoError).toBeNull();
  });

  it("starts once when callbacks arrive inline, and calls the latest ones", async () => {
    const first = vi.fn();
    const second = vi.fn();
    // Kept beside the one test that renders it.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const tree = (onCustomerInfoUpdated: () => void) => (
      <PaymentsProvider entitlementName="Pro" callbacks={{ onCustomerInfoUpdated }}>
        {null}
      </PaymentsProvider>
    );
    const { rerender } = render(tree(first));
    // The start-up read reaches the callbacks of that render.
    await waitFor(() => expect(first).toHaveBeenCalledOnce());

    rerender(tree(second));
    await act(async () => {});
    act(() => emitCustomerInfo(customerInfo()));

    expect(Purchases.getCustomerInfo).toHaveBeenCalledOnce();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });

  it("honours a new entitlement name without starting again", async () => {
    let isPro = false;
    function Probe() {
      // The probe reports what the component saw on its last render.
      // oxlint-disable-next-line react/globals
      isPro = usePayments().isPro;
      return null;
    }
    // Kept beside the one test that renders it.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const tree = (entitlementName: string) => (
      <PaymentsProvider entitlementName={entitlementName}>
        <Probe />
      </PaymentsProvider>
    );
    const { rerender } = render(tree("Pro"));
    await waitFor(() => expect(listenerCount()).toBe(1));

    rerender(tree("Legacy"));
    act(() => emitCustomerInfo(customerInfo([entitlement({ identifier: "Legacy" })])));

    expect(isPro).toBe(true);
    expect(Purchases.isConfigured).toHaveBeenCalledOnce();
  });

  it("leaves RevenueCat alone when unmounted before the start finished", async () => {
    const check = deferred<boolean>();
    vi.mocked(Purchases.isConfigured).mockReturnValue(check.promise);
    const { unmount } = renderInPayments(() => usePayments());

    unmount();
    await act(async () => check.resolve(true));

    expect(listenerCount()).toBe(0);
    expect(Purchases.getCustomerInfo).not.toHaveBeenCalled();
  });

  describe("purchasePackage", () => {
    it("resolves true and makes the person Pro when the purchase grants the entitlement", async () => {
      const { result } = await renderReady();
      const pkg = annualPackage();
      vi.mocked(Purchases.purchasePackage).mockResolvedValue(
        purchaseResult(customerInfo([entitlement()]), pkg),
      );

      let outcome: boolean | undefined;
      await act(async () => {
        outcome = await result.current.purchasePackage(pkg);
      });

      expect(outcome).toBe(true);
      expect(result.current.isPro).toBe(true);
    });

    it("resolves false when the purchase leaves the entitlement inactive", async () => {
      const { result } = await renderReady();
      const pkg = annualPackage();
      vi.mocked(Purchases.purchasePackage).mockResolvedValue(purchaseResult(customerInfo(), pkg));

      let outcome: boolean | undefined;
      await act(async () => {
        outcome = await result.current.purchasePackage(pkg);
      });

      expect(outcome).toBe(false);
    });

    it("resolves undefined and reports nothing when the person cancels", async () => {
      const onError = vi.fn();
      const { result } = await renderReady({ callbacks: { onError } });
      vi.mocked(Purchases.purchasePackage).mockRejectedValue(
        purchasesError(PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR),
      );

      let outcome: boolean | undefined = false;
      await act(async () => {
        outcome = await result.current.purchasePackage(annualPackage());
      });

      expect(outcome).toBeUndefined();
      expect(onError).not.toHaveBeenCalled();
    });

    it.each(FAILURE_CODE_NAMES)(
      "resolves false and reports PURCHASE_FAILED on %s, never a cancel",
      async (name) => {
        const onError = vi.fn();
        const { result } = await renderReady({ callbacks: { onError } });
        const pkg = annualPackage();
        const failure = purchasesError(PURCHASES_ERROR_CODE[name]);
        vi.mocked(Purchases.purchasePackage).mockRejectedValue(failure);

        let outcome: boolean | undefined;
        await act(async () => {
          outcome = await result.current.purchasePackage(pkg);
        });

        expect(outcome).toBe(false);
        expect(onError).toHaveBeenCalledWith(
          expect.objectContaining({ code: "PURCHASE_FAILED", package: pkg, cause: failure }),
        );
      },
    );
  });

  describe("restorePurchases", () => {
    it("resolves true and makes the person Pro when the entitlement comes back", async () => {
      const { result } = await renderReady();
      vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

      let outcome = false;
      await act(async () => {
        outcome = await result.current.restorePurchases();
      });

      expect(outcome).toBe(true);
      expect(result.current.isPro).toBe(true);
    });

    it("resolves false when nothing is restored", async () => {
      const { result } = await renderReady();
      vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo());

      let outcome = true;
      await act(async () => {
        outcome = await result.current.restorePurchases();
      });

      expect(outcome).toBe(false);
    });

    it.each(FAILURE_CODE_NAMES)("resolves false and reports RESTORE_FAILED on %s", async (name) => {
      const onError = vi.fn();
      const { result } = await renderReady({ callbacks: { onError } });
      const failure = purchasesError(PURCHASES_ERROR_CODE[name]);
      vi.mocked(Purchases.restorePurchases).mockRejectedValue(failure);

      let outcome = true;
      await act(async () => {
        outcome = await result.current.restorePurchases();
      });

      expect(outcome).toBe(false);
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "RESTORE_FAILED", cause: failure }),
      );
    });
  });
});
