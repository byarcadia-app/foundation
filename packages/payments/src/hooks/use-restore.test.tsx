import { act } from "@testing-library/react";
import Purchases, { PURCHASES_ERROR_CODE } from "react-native-purchases";
import type { CustomerInfo } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import { customerInfo, entitlement, purchasesError } from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { renderInPayments } from "#test/render.tsx";

import { useRestore } from "./use-restore.ts";

function renderRestore() {
  const onTrackEvent = vi.fn();
  const onRestoreSuccess = vi.fn();
  const onRestoreFailed = vi.fn();
  const rendered = renderInPayments(
    () => useRestore<"settings">({ source: "settings", onRestoreSuccess, onRestoreFailed }),
    { callbacks: { onTrackEvent } },
  );

  return { ...rendered, onTrackEvent, onRestoreSuccess, onRestoreFailed };
}

describe("useRestore", () => {
  it("resolves true, tracks and calls onRestoreSuccess when the entitlement comes back", async () => {
    const { result, onTrackEvent, onRestoreSuccess, onRestoreFailed } = renderRestore();
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo([entitlement()]));

    let isRestored = false;
    await act(async () => {
      isRestored = await result.current.restore();
    });

    expect(isRestored).toBe(true);
    expect(onRestoreSuccess).toHaveBeenCalledOnce();
    expect(onRestoreFailed).not.toHaveBeenCalled();
    expect(onTrackEvent.mock.calls).toEqual([
      ["restore_purchases", { source: "settings" }],
      ["restore_purchases_success", { source: "settings" }],
    ]);
  });

  it("resolves false, tracks and calls onRestoreFailed when nothing comes back", async () => {
    const { result, onTrackEvent, onRestoreSuccess, onRestoreFailed } = renderRestore();
    vi.mocked(Purchases.restorePurchases).mockResolvedValue(customerInfo());

    let isRestored = true;
    await act(async () => {
      isRestored = await result.current.restore();
    });

    expect(isRestored).toBe(false);
    expect(onRestoreFailed).toHaveBeenCalledOnce();
    expect(onRestoreSuccess).not.toHaveBeenCalled();
    expect(onTrackEvent).toHaveBeenLastCalledWith("restore_failed", { source: "settings" });
  });

  it("resolves false, tracks and calls onRestoreFailed when the store fails", async () => {
    const { result, onTrackEvent, onRestoreFailed } = renderRestore();
    vi.mocked(Purchases.restorePurchases).mockRejectedValue(
      purchasesError(PURCHASES_ERROR_CODE.STORE_PROBLEM_ERROR),
    );

    let isRestored = true;
    await act(async () => {
      isRestored = await result.current.restore();
    });

    expect(isRestored).toBe(false);
    expect(onRestoreFailed).toHaveBeenCalledOnce();
    expect(onTrackEvent).toHaveBeenLastCalledWith("restore_failed", { source: "settings" });
  });

  it("is restoring until the store answers", async () => {
    const { result } = renderRestore();
    const answer = deferred<CustomerInfo>();
    vi.mocked(Purchases.restorePurchases).mockReturnValue(answer.promise);
    expect(result.current.isRestoring).toBe(false);

    let pending = Promise.resolve(false);
    act(() => {
      pending = result.current.restore();
    });
    expect(result.current.isRestoring).toBe(true);

    await act(async () => {
      answer.resolve(customerInfo());
      await pending;
    });
    expect(result.current.isRestoring).toBe(false);
  });

  it("asks the store once when restore is called again while one runs", async () => {
    const { result, onRestoreSuccess } = renderRestore();
    const answer = deferred<CustomerInfo>();
    vi.mocked(Purchases.restorePurchases).mockReturnValue(answer.promise);

    let outcomes: boolean[] = [];
    await act(async () => {
      const first = result.current.restore();
      const second = result.current.restore();
      answer.resolve(customerInfo([entitlement()]));
      outcomes = await Promise.all([first, second]);
    });

    expect(Purchases.restorePurchases).toHaveBeenCalledOnce();
    expect(onRestoreSuccess).toHaveBeenCalledOnce();
    expect(outcomes).toEqual([true, true]);
  });
});
