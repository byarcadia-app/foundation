import { act, render, screen, waitFor } from "@testing-library/react";
import type { CustomerInfo } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import { usePurchaseFlow } from "#src/purchase-flow/use-purchase-flow.ts";
import {
  createFakePurchases,
  customerInfo,
  ENTITLEMENT,
  entitlement,
  lifetimeEntitlement,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";
import { purchases } from "#test/spied-purchases.ts";

import { PaymentsProvider } from "./payments-provider.tsx";
import { usePayments } from "./use-payments.ts";

async function renderReady(props: ProviderProps = {}) {
  const rendered = renderInPayments(() => usePayments(), props);
  await waitFor(() => expect(rendered.result.current.isReady).toBe(true));

  return rendered;
}

/** The entitlement state beside Restore, as a screen that offers it reads both. */
function renderWithRestore() {
  return renderInPayments(() => {
    const { restore } = usePurchaseFlow<"settings">("settings");

    return { ...usePayments(), restore };
  });
}

/** The Pro state the nearest provider holds, as a status named `label` once customer info arrives. */
function Pro({ label }: { label: string }) {
  const { isCustomerInfoLoaded, isPro } = usePayments();

  return isCustomerInfoLoaded ? <output aria-label={label}>{String(isPro)}</output> : null;
}

/** A trial the person has cancelled: Pro until it ends, then nothing. */
const cancelledTrial = () => customerInfo([entitlement({ periodType: "TRIAL", willRenew: false })]);

describe("PaymentsProvider", () => {
  it("reads each provider's own purchases when two render side by side", async () => {
    const owner = createFakePurchases({ customerInfo: customerInfo([entitlement()]) });
    const newcomer = createFakePurchases();

    render(
      <>
        <PaymentsProvider purchases={owner} entitlementName={ENTITLEMENT}>
          <Pro label="owner" />
        </PaymentsProvider>
        <PaymentsProvider purchases={newcomer} entitlementName={ENTITLEMENT}>
          <Pro label="newcomer" />
        </PaymentsProvider>
      </>,
    );

    expect((await screen.findByRole("status", { name: "owner" })).textContent).toBe("true");
    expect((await screen.findByRole("status", { name: "newcomer" })).textContent).toBe("false");

    act(() => newcomer.emitCustomerInfo(customerInfo([entitlement()])));

    expect(screen.getByRole("status", { name: "newcomer" }).textContent).toBe("true");
    expect(owner.listenerCount()).toBe(1);
    expect(newcomer.listenerCount()).toBe(1);
  });

  it("hands usePayments the entitlement state, not its own plumbing or store actions", async () => {
    const { result } = await renderReady({
      callbacks: { onError: vi.fn(), onTrackEvent: vi.fn() },
    });

    expect(Object.keys(result.current).sort()).toEqual([
      "customerInfoError",
      "entitlementStatus",
      "expirationDate",
      "initError",
      "isCustomerInfoLoaded",
      "isInTrial",
      "isLifetime",
      "isPro",
      "isReady",
      "managementURL",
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

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));
    expect(result.current.isPro).toBe(true);
    const rendersAfterChange = renders;

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));

    expect(renders).toBe(rendersAfterChange);
  });

  it("reads customer info only once the app has configured RevenueCat", async () => {
    const check = deferred<boolean>();
    vi.mocked(purchases.isConfigured).mockReturnValue(check.promise);
    const { result } = renderInPayments(() => usePayments());

    await act(async () => {});
    expect(result.current.isReady).toBe(false);
    expect(purchases.getCustomerInfo).not.toHaveBeenCalled();

    await act(async () => check.resolve(true));

    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));
    expect(result.current.isReady).toBe(true);
  });

  it("reports INIT_FAILED and stays not ready when rendered before the app configured RevenueCat", async () => {
    const onError = vi.fn();
    vi.mocked(purchases.isConfigured).mockResolvedValue(false);

    const { result } = renderInPayments(() => usePayments(), { callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "init" }),
    );
    expect(result.current.isReady).toBe(false);
    expect(result.current.initError).toMatchObject({ code: "INIT_FAILED" });
    expect(purchases.getCustomerInfo).not.toHaveBeenCalled();
    expect(purchases.listenerCount()).toBe(0);
  });

  it("reports INIT_FAILED with the cause when the configuration check throws", async () => {
    const onError = vi.fn();
    const failure = new Error("native module missing");
    vi.mocked(purchases.isConfigured).mockRejectedValue(failure);

    const { result } = renderInPayments(() => usePayments(), { callbacks: { onError } });

    await waitFor(() => expect(onError).toHaveBeenCalledWith(failure, { operation: "init" }));
    expect(result.current.isReady).toBe(false);
    expect(result.current.initError).toMatchObject({ code: "INIT_FAILED", cause: failure });
  });

  it("makes a person Pro when their customer info carries the entitlement", async () => {
    const { result } = await renderReady();

    act(() =>
      purchases.emitCustomerInfo(customerInfo([entitlement()], "https://apps.apple.com/account")),
    );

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

      act(() => purchases.emitCustomerInfo(customerInfo([entitlement({ periodType })])));

      expect(result.current).toMatchObject({ isPro: true, isInTrial });
    },
  );

  it("ignores an active entitlement under another name", async () => {
    const { result } = await renderReady();

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement({ identifier: "Legacy" })])));

    expect(result.current.isPro).toBe(false);
  });

  it("hands onCustomerInfoUpdated the customer info and the derived state", async () => {
    const onCustomerInfoUpdated = vi.fn();
    await renderReady({ callbacks: { onCustomerInfoUpdated } });
    const info = customerInfo([entitlement({ periodType: "TRIAL" })]);

    act(() => purchases.emitCustomerInfo(info));

    expect(onCustomerInfoUpdated).toHaveBeenCalledWith(info, {
      isPro: true,
      isInTrial: true,
      expirationDate: "2026-10-01T10:00:00.000Z",
    });
  });

  it("exposes when the entitlement ends, and nothing without one", async () => {
    const { result } = await renderReady();

    act(() =>
      purchases.emitCustomerInfo(
        customerInfo([
          entitlement({ periodType: "TRIAL", expirationDate: "2026-09-08T10:00:00Z" }),
        ]),
      ),
    );
    expect(result.current.expirationDate).toBe("2026-09-08T10:00:00Z");

    act(() => purchases.emitCustomerInfo(customerInfo()));
    expect(result.current.expirationDate).toBeNull();
  });

  it("reads a Lifetime unlock as Pro with no end date and no trial", async () => {
    const onCustomerInfoUpdated = vi.fn();
    const { result } = await renderReady({ callbacks: { onCustomerInfoUpdated } });

    act(() => purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement])));

    expect(result.current).toMatchObject({
      isPro: true,
      isLifetime: true,
      isInTrial: false,
      expirationDate: null,
    });
    expect(onCustomerInfoUpdated).toHaveBeenLastCalledWith(expect.anything(), {
      isPro: true,
      isInTrial: false,
      expirationDate: null,
    });
  });

  it("reads no Lifetime unlock for a subscriber or a person without the entitlement", async () => {
    const { result } = await renderReady();
    expect(result.current.isLifetime).toBe(false);

    act(() => purchases.emitCustomerInfo(customerInfo([lifetimeEntitlement])));
    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));
    expect(result.current).toMatchObject({ isPro: true, isLifetime: false });

    act(() => purchases.emitCustomerInfo(customerInfo()));
    expect(result.current).toMatchObject({ isPro: false, isLifetime: false, expirationDate: null });
  });

  it("exposes whether the entitlement renews, and null without one", async () => {
    const { result } = await renderReady();
    expect(result.current.willRenew).toBeNull();

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement({ willRenew: false })])));
    expect(result.current.willRenew).toBe(false);

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement({ willRenew: true })])));
    expect(result.current.willRenew).toBe(true);

    act(() => purchases.emitCustomerInfo(customerInfo()));
    expect(result.current.willRenew).toBeNull();
  });

  describe("entitlementStatus", () => {
    it.each([
      ["inactive", "has not bought", customerInfo()],
      ["active", "has bought", customerInfo([entitlement()])],
    ] as const)(
      "is loading until customer info arrives, then %s for a person who %s",
      async (status, _person, info) => {
        const startUpRead = deferred<CustomerInfo>();
        vi.mocked(purchases.getCustomerInfo).mockReturnValue(startUpRead.promise);
        const { result } = renderInPayments(() => usePayments());
        expect(result.current.entitlementStatus).toBe("loading");

        await waitFor(() => expect(result.current.isReady).toBe(true));
        expect(result.current.entitlementStatus).toBe("loading");

        await act(async () => startUpRead.resolve(info));
        expect(result.current.entitlementStatus).toBe(status);
      },
    );

    it("is unknown once the start-up read fails, until customer info arrives", async () => {
      vi.mocked(purchases.getCustomerInfo).mockRejectedValue(new Error("offline"));
      const { result } = await renderReady();

      await waitFor(() => expect(result.current.entitlementStatus).toBe("unknown"));

      act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));

      expect(result.current.entitlementStatus).toBe("active");
    });

    it.each([
      ["active", "brings the entitlement back", customerInfo([entitlement()])],
      ["inactive", "finds nothing", customerInfo()],
    ] as const)("turns from unknown to %s when a restore %s", async (status, _restore, info) => {
      vi.mocked(purchases.getCustomerInfo).mockRejectedValue(new Error("offline"));
      vi.mocked(purchases.restorePurchases).mockResolvedValue(info);
      const { result } = renderWithRestore();
      await waitFor(() => expect(result.current.entitlementStatus).toBe("unknown"));

      await act(async () => result.current.restore());

      expect(result.current.entitlementStatus).toBe(status);
    });

    it("is unknown when the app never configured RevenueCat", async () => {
      vi.mocked(purchases.isConfigured).mockResolvedValue(false);
      const { result } = renderInPayments(() => usePayments());
      expect(result.current.entitlementStatus).toBe("loading");

      await waitFor(() => expect(result.current.entitlementStatus).toBe("unknown"));
    });

    it("is unknown when the configuration check throws, until a restore answers", async () => {
      vi.mocked(purchases.isConfigured).mockRejectedValue(new Error("native module missing"));
      vi.mocked(purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));
      const { result } = renderWithRestore();
      await waitFor(() => expect(result.current.entitlementStatus).toBe("unknown"));

      await act(async () => result.current.restore());

      expect(result.current.initError).not.toBeNull();
      expect(result.current.entitlementStatus).toBe("active");
    });
  });

  describe("devOverride", () => {
    it("stands in for the store's entitlement in a development build", async () => {
      vi.mocked(purchases.getCustomerInfo).mockResolvedValue(customerInfo());
      const { result } = renderInPayments(() => usePayments(), { devOverride: true });

      expect(result.current).toMatchObject({ isPro: true, isCustomerInfoLoaded: true });

      await waitFor(() => expect(purchases.getCustomerInfo).toHaveBeenCalled());
      act(() => purchases.emitCustomerInfo(cancelledTrial()));

      expect(result.current).toMatchObject({
        isPro: true,
        isInTrial: false,
        isLifetime: false,
        expirationDate: null,
        willRenew: null,
      });
    });

    it("hides the store's Lifetime unlock in a development build", async () => {
      vi.mocked(purchases.getCustomerInfo).mockResolvedValue(customerInfo([lifetimeEntitlement]));
      const onCustomerInfoUpdated = vi.fn();
      const { result } = renderInPayments(() => usePayments(), {
        devOverride: true,
        callbacks: { onCustomerInfoUpdated },
      });

      await waitFor(() => expect(onCustomerInfoUpdated).toHaveBeenCalled());

      expect(result.current).toMatchObject({ isPro: true, isLifetime: false });
    });

    it("takes Pro away in a development build when false", async () => {
      const onCustomerInfoUpdated = vi.fn();
      vi.mocked(purchases.getCustomerInfo).mockResolvedValue(cancelledTrial());
      const { result } = renderInPayments(() => usePayments(), {
        devOverride: false,
        callbacks: { onCustomerInfoUpdated },
      });

      await waitFor(() => expect(onCustomerInfoUpdated).toHaveBeenCalled());

      expect(result.current).toMatchObject({ isPro: false, isInTrial: false });
    });

    it.each([
      [true, "active", customerInfo()],
      [false, "inactive", customerInfo([entitlement()])],
    ] as const)(
      "answers entitlementStatus at once in a development build: %s is %s",
      async (devOverride, status, info) => {
        vi.mocked(purchases.getCustomerInfo).mockResolvedValue(info);
        const onCustomerInfoUpdated = vi.fn();
        const { result } = renderInPayments(() => usePayments(), {
          devOverride,
          callbacks: { onCustomerInfoUpdated },
        });
        expect(result.current.entitlementStatus).toBe(status);

        await waitFor(() => expect(onCustomerInfoUpdated).toHaveBeenCalled());

        expect(result.current.entitlementStatus).toBe(status);
      },
    );

    it("is ignored in a Release build", async () => {
      vi.stubGlobal("__DEV__", false);
      vi.mocked(purchases.getCustomerInfo).mockResolvedValue(cancelledTrial());
      const { result } = renderInPayments(() => usePayments(), { devOverride: false });

      await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));

      expect(result.current).toMatchObject({
        entitlementStatus: "active",
        isPro: true,
        isInTrial: true,
        willRenew: false,
      });
    });
  });

  it("removes its customer info listener on unmount", async () => {
    const { unmount } = await renderReady();
    expect(purchases.listenerCount()).toBe(1);

    unmount();

    expect(purchases.listenerCount()).toBe(0);
  });

  it("reads customer info right after configuring, before the SDK reports any", async () => {
    vi.mocked(purchases.getCustomerInfo).mockResolvedValue(customerInfo([entitlement()]));

    const { result } = renderInPayments(() => usePayments());
    expect(result.current.isCustomerInfoLoaded).toBe(false);

    await waitFor(() => expect(result.current.isCustomerInfoLoaded).toBe(true));
    expect(result.current.isPro).toBe(true);
  });

  it("drops the start-up read when the SDK reported newer customer info first", async () => {
    const startUpRead = deferred<CustomerInfo>();
    vi.mocked(purchases.getCustomerInfo).mockReturnValue(startUpRead.promise);
    const { result } = await renderReady();

    act(() => purchases.emitCustomerInfo(customerInfo([entitlement()])));
    await act(async () => startUpRead.resolve(customerInfo()));

    expect(result.current.isPro).toBe(true);
  });

  it("reports CUSTOMER_INFO_FAILED and waits for the SDK when the start-up read fails", async () => {
    const onError = vi.fn();
    vi.mocked(purchases.getCustomerInfo).mockRejectedValue(new Error("offline"));
    const { result } = await renderReady({ callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "customerInfo" }),
    );
    expect(result.current.isCustomerInfoLoaded).toBe(false);

    act(() => purchases.emitCustomerInfo(customerInfo()));

    expect(result.current.isCustomerInfoLoaded).toBe(true);
  });

  it("exposes a failed start-up read until customer info arrives", async () => {
    const failure = new Error("offline");
    vi.mocked(purchases.getCustomerInfo).mockRejectedValue(failure);
    const { result } = await renderReady();

    await waitFor(() =>
      expect(result.current.customerInfoError).toMatchObject({
        code: "CUSTOMER_INFO_FAILED",
        cause: failure,
      }),
    );

    act(() => purchases.emitCustomerInfo(customerInfo()));

    expect(result.current.customerInfoError).toBeNull();
  });

  it("starts once when callbacks arrive inline, and calls the latest ones", async () => {
    const first = vi.fn();
    const second = vi.fn();
    // Kept beside the one test that renders it.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const tree = (onCustomerInfoUpdated: () => void) => (
      <PaymentsProvider
        purchases={purchases}
        entitlementName="Pro"
        callbacks={{ onCustomerInfoUpdated }}>
        {null}
      </PaymentsProvider>
    );
    const { rerender } = render(tree(first));
    // The start-up read reaches the callbacks of that render.
    await waitFor(() => expect(first).toHaveBeenCalledOnce());

    rerender(tree(second));
    await act(async () => {});
    act(() => purchases.emitCustomerInfo(customerInfo()));

    expect(purchases.getCustomerInfo).toHaveBeenCalledOnce();
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();
  });

  it("honours a new entitlement name without starting again", async () => {
    // Kept beside the one test that renders it.
    // oxlint-disable-next-line unicorn/consistent-function-scoping
    const tree = (entitlementName: string) => (
      <PaymentsProvider purchases={purchases} entitlementName={entitlementName}>
        <Pro label="probe" />
      </PaymentsProvider>
    );
    const { rerender } = render(tree("Pro"));
    await waitFor(() => expect(purchases.listenerCount()).toBe(1));

    rerender(tree("Legacy"));
    act(() => purchases.emitCustomerInfo(customerInfo([entitlement({ identifier: "Legacy" })])));

    expect(screen.getByRole("status", { name: "probe" }).textContent).toBe("true");
    expect(purchases.isConfigured).toHaveBeenCalledOnce();
  });

  it("leaves RevenueCat alone when unmounted before the start finished", async () => {
    const check = deferred<boolean>();
    vi.mocked(purchases.isConfigured).mockReturnValue(check.promise);
    const { unmount } = renderInPayments(() => usePayments());

    unmount();
    await act(async () => check.resolve(true));

    expect(purchases.listenerCount()).toBe(0);
    expect(purchases.getCustomerInfo).not.toHaveBeenCalled();
  });
});
