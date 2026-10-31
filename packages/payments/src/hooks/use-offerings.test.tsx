import { act, waitFor } from "@testing-library/react";
import Purchases, { INTRO_ELIGIBILITY_STATUS } from "react-native-purchases";
import type { IntroEligibility, PurchasesOfferings } from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  annualPackage,
  discountedFirstMonth,
  eligibility,
  monthlyPackage,
  offering,
  offerings,
  rescuePackage,
  standardOfferings,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { setPlatformOS } from "#test/react-native.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";

import { useOfferings } from "./use-offerings.ts";

async function renderLoaded(props: ProviderProps = {}) {
  const rendered = renderInPayments(() => useOfferings(), props);
  await waitFor(() => expect(rendered.result.current.annualOffer).toBeDefined());

  return rendered;
}

describe("useOfferings", () => {
  it("resolves monthly and annual from the default offering, and annual from the rescue offering", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = await renderLoaded();

    expect(result.current.annualOffer?.product.identifier).toBe("annual");
    expect(result.current.monthlyOffer?.product.identifier).toBe("monthly");
    expect(result.current.rescueOffer?.product.identifier).toBe("rescue_annual");
  });

  it("reads the offering identifiers the provider is given", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(
      offerings(
        offering("premium", [annualPackage(undefined, "premium"), monthlyPackage(null, "premium")]),
        offering("win-back", [rescuePackage("win-back")]),
      ),
    );

    const { result } = await renderLoaded({
      offerings: { default: "premium", rescue: "win-back" },
    });

    expect(result.current.monthlyOffer?.presentedOfferingContext.offeringIdentifier).toBe(
      "premium",
    );
    expect(result.current.rescueOffer?.presentedOfferingContext.offeringIdentifier).toBe(
      "win-back",
    );
  });

  it("leaves an offer undefined when its package is missing", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.monthlyOffer).toBeUndefined();
    expect(result.current.rescueOffer).toBeUndefined();
  });

  describe("trial on iOS", () => {
    it.each([
      ["ELIGIBLE", INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE, true],
      ["INELIGIBLE", INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_INELIGIBLE, false],
      ["UNKNOWN", INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_UNKNOWN, false],
      [
        "NO_INTRO_OFFER_EXISTS",
        INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS,
        false,
      ],
    ])("reports a trial for %s: %s", async (_label, status, hasTrial) => {
      vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(Purchases.checkTrialOrIntroductoryPriceEligibility).mockResolvedValue(
        eligibility("annual", status),
      );

      const { result } = await renderLoaded();

      expect(result.current.annualHasTrial).toBe(hasTrial);
      expect(result.current.monthlyHasTrial).toBe(false);
      // Only the product with a free intro price is asked about.
      expect(Purchases.checkTrialOrIntroductoryPriceEligibility).toHaveBeenCalledWith(["annual"]);
    });

    it("reports no trial when the store has no answer for the product", async () => {
      vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());

      const { result } = await renderLoaded();

      expect(result.current.annualHasTrial).toBe(false);
    });

    it("reports no trial and TRIAL_ELIGIBILITY_FAILED when the check fails, and still loads the offers", async () => {
      const onError = vi.fn();
      vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(Purchases.checkTrialOrIntroductoryPriceEligibility).mockRejectedValue(
        new Error("store unavailable"),
      );

      const { result } = await renderLoaded({ callbacks: { onError } });

      expect(result.current.annualHasTrial).toBe(false);
      expect(result.current.error).toBeNull();
      expect(onError).toHaveBeenCalledWith(
        expect.objectContaining({ code: "TRIAL_ELIGIBILITY_FAILED" }),
      );
    });

    it("keeps loading until the eligibility answer arrives", async () => {
      const answer = deferred<Record<string, IntroEligibility>>();
      vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(Purchases.checkTrialOrIntroductoryPriceEligibility).mockReturnValue(answer.promise);

      const { result } = renderInPayments(() => useOfferings());
      await waitFor(() =>
        expect(Purchases.checkTrialOrIntroductoryPriceEligibility).toHaveBeenCalled(),
      );
      expect(result.current.isLoading).toBe(true);

      await act(async () =>
        answer.resolve(
          eligibility("annual", INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE),
        ),
      );

      expect(result.current.isLoading).toBe(false);
      expect(result.current.annualHasTrial).toBe(true);
    });
  });

  it("takes a free intro price alone as a trial off iOS, where the SDK cannot tell", async () => {
    setPlatformOS("android");
    vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = await renderLoaded();

    expect(result.current.annualHasTrial).toBe(true);
    expect(Purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it("does not count a paid intro price as a trial, and does not ask about it", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage(discountedFirstMonth), monthlyPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.annualHasTrial).toBe(false);
    expect(Purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it("computes the annual and rescue savings, floored", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = await renderLoaded();

    // 12 × 14,99 = 179,88 against 99,99; and 69,99 against 99,99.
    expect(result.current.annualDiscountPercentage).toBe(44);
    expect(result.current.rescueOffsetDiscountPercentage).toBe(30);
  });

  it("has no discount without the offer to compare against", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.annualDiscountPercentage).toBeUndefined();
    expect(result.current.rescueOffsetDiscountPercentage).toBeUndefined();
  });

  it("reads as loading from the first frame until the offers arrive", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = renderInPayments(() => useOfferings());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.annualOffer).toBeUndefined();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeDefined();
    expect(result.current.error).toBeNull();
  });

  it("stops loading and hands over the init error when the SDK never started", async () => {
    vi.mocked(Purchases.isConfigured).mockResolvedValue(false);
    const { result } = renderInPayments(() => useOfferings());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toMatchObject({ code: "INIT_FAILED" });
    expect(Purchases.getOfferings).not.toHaveBeenCalled();
  });

  it("fetches again on refetch and clears the error once it succeeds", async () => {
    vi.mocked(Purchases.getOfferings)
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(standardOfferings());

    const { result } = renderInPayments(() => useOfferings());
    await waitFor(() => expect(result.current.error).toMatchObject({ code: "OFFERINGS_FAILED" }));

    act(() => result.current.refetch());

    await waitFor(() => expect(result.current.annualOffer).toBeDefined());
    expect(result.current.error).toBeNull();
    expect(Purchases.getOfferings).toHaveBeenCalledTimes(2);
  });

  it("ignores a fetch that settles after a newer one", async () => {
    const stale = deferred<PurchasesOfferings>();
    vi.mocked(Purchases.getOfferings)
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValueOnce(standardOfferings());
    let refetchKey = 1;

    const { rerender, result } = renderInPayments(() => useOfferings({ refetchKey }));
    await waitFor(() => expect(Purchases.getOfferings).toHaveBeenCalledOnce());
    refetchKey = 2;
    rerender();
    await waitFor(() => expect(result.current.monthlyOffer).toBeDefined());

    await act(async () => stale.resolve(offerings(offering("default", [annualPackage()]))));

    expect(result.current.monthlyOffer).toBeDefined();
    expect(result.current.isLoading).toBe(false);
  });

  it("is loading while the fetch is in flight and settles after it", async () => {
    const fetch = deferred<PurchasesOfferings>();
    vi.mocked(Purchases.getOfferings).mockReturnValue(fetch.promise);

    const { result } = renderInPayments(() => useOfferings());
    await waitFor(() => expect(result.current.isLoading).toBe(true));

    fetch.resolve(standardOfferings());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeDefined();
  });

  it("reports OFFERINGS_FAILED and leaves the offers undefined when the fetch fails", async () => {
    const onError = vi.fn();
    vi.mocked(Purchases.getOfferings).mockRejectedValue(new Error("network"));

    const { result } = renderInPayments(() => useOfferings(), { callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "OFFERINGS_FAILED" })),
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeUndefined();
    expect(result.current.error).toMatchObject({ code: "OFFERINGS_FAILED" });
  });

  it("fetches again when the refetch key changes", async () => {
    vi.mocked(Purchases.getOfferings).mockResolvedValue(standardOfferings());
    let refetchKey = "2026-09-26";

    const { rerender, result } = renderInPayments(() => useOfferings({ refetchKey }));
    await waitFor(() => expect(result.current.annualOffer).toBeDefined());

    refetchKey = "2026-09-27";
    rerender();

    await waitFor(() => expect(Purchases.getOfferings).toHaveBeenCalledTimes(2));
  });
});
