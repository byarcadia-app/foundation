import { act, waitFor } from "@testing-library/react";
import type {
  IntroEligibility,
  PurchasesOfferings,
  PurchasesPackage,
} from "react-native-purchases";
import { describe, expect, it, vi } from "vite-plus/test";

import {
  INTRO_ELIGIBILITY_STATUS,
  annualPackage,
  discountedFirstMonth,
  eligibility,
  freeWeek,
  lifetimePackage,
  monthlyPackage,
  offering,
  offerings,
  rescueLifetimePackage,
  rescuePackage,
  standardOfferings,
} from "#src/testing/index.ts";
import { deferred } from "#test/deferred.ts";
import { setPlatformOS } from "#test/react-native.ts";
import { renderInPayments, type ProviderProps } from "#test/render.tsx";
import { purchases } from "#test/spied-purchases.ts";

import { useOfferings } from "./use-offerings.ts";

async function renderLoaded(props: ProviderProps = {}) {
  const rendered = renderInPayments(() => useOfferings(), props);
  await waitFor(() => expect(rendered.result.current.annualOffer).toBeDefined());

  return rendered;
}

describe("useOfferings", () => {
  it("resolves monthly and annual from the default offering, and annual from the rescue offering", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = await renderLoaded();

    expect(result.current.annualOffer?.product.identifier).toBe("annual");
    expect(result.current.monthlyOffer?.product.identifier).toBe("monthly");
    expect(result.current.rescueOffer?.product.identifier).toBe("rescue_annual");
  });

  it("resolves the Lifetime unlock of each offering, and keeps the rescue offer annual", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      standardOfferings({ lifetime: lifetimePackage(), rescueLifetime: rescueLifetimePackage() }),
    );

    const { result } = await renderLoaded();

    expect(result.current.lifetimeOffer?.product.identifier).toBe("lifetime");
    expect(result.current.rescueLifetimeOffer?.product.identifier).toBe("rescue_lifetime");
    expect(result.current.rescueOffer?.product.identifier).toBe("rescue_annual");
  });

  it("reads the offering identifiers the provider is given", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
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
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.monthlyOffer).toBeUndefined();
    expect(result.current.lifetimeOffer).toBeUndefined();
    expect(result.current.rescueOffer).toBeUndefined();
    expect(result.current.rescueLifetimeOffer).toBeUndefined();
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
      vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(purchases.checkTrialOrIntroductoryPriceEligibility).mockResolvedValue(
        eligibility("annual", status),
      );

      const { result } = await renderLoaded();

      expect(result.current.annualHasTrial).toBe(hasTrial);
      expect(result.current.monthlyHasTrial).toBe(false);
      // Only the product with a free intro price is asked about.
      expect(purchases.checkTrialOrIntroductoryPriceEligibility).toHaveBeenCalledWith(["annual"]);
    });

    it("reports no trial when the store has no answer for the product", async () => {
      vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());

      const { result } = await renderLoaded();

      expect(result.current.annualHasTrial).toBe(false);
    });

    it("reports no trial and TRIAL_ELIGIBILITY_FAILED when the check fails, and still loads the offers", async () => {
      const onError = vi.fn();
      vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(purchases.checkTrialOrIntroductoryPriceEligibility).mockRejectedValue(
        new Error("store unavailable"),
      );

      const { result } = await renderLoaded({ callbacks: { onError } });

      expect(result.current.annualHasTrial).toBe(false);
      expect(result.current.error).toBeNull();
      expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "trialEligibility" });
    });

    it("keeps loading until the eligibility answer arrives", async () => {
      const answer = deferred<Record<string, IntroEligibility>>();
      vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());
      vi.mocked(purchases.checkTrialOrIntroductoryPriceEligibility).mockReturnValue(answer.promise);

      const { result } = renderInPayments(() => useOfferings());
      await waitFor(() =>
        expect(purchases.checkTrialOrIntroductoryPriceEligibility).toHaveBeenCalled(),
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

  it("never asks the store about a trial of a Lifetime unlock", async () => {
    // A store product of its own would have no intro price: this one forces the question.
    const lifetime = lifetimePackage();
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      standardOfferings({
        lifetime: { ...lifetime, product: { ...lifetime.product, introPrice: freeWeek } },
      }),
    );

    await renderLoaded();

    expect(purchases.checkTrialOrIntroductoryPriceEligibility).toHaveBeenCalledExactlyOnceWith([
      "annual",
    ]);
  });

  it("takes a free intro price alone as a trial off iOS, where the SDK cannot tell", async () => {
    setPlatformOS("android");
    vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = await renderLoaded();

    expect(result.current.annualHasTrial).toBe(true);
    expect(purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it("does not count a paid intro price as a trial, and does not ask about it", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage(discountedFirstMonth), monthlyPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.annualHasTrial).toBe(false);
    expect(purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it("computes the annual and rescue savings, floored", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      standardOfferings({ lifetime: lifetimePackage(), rescueLifetime: rescueLifetimePackage() }),
    );

    const { result } = await renderLoaded();

    // 12 × 14,99 = 179,88 against 99,99; 69,99 against 99,99; and 199,99 against 299,99.
    expect(result.current.annualDiscountPercentage).toBe(44);
    expect(result.current.rescueOffsetDiscountPercentage).toBe(30);
    expect(result.current.rescueLifetimeDiscountPercentage).toBe(33);
  });

  it("has no discount without the offer to compare against", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      offerings(offering("default", [annualPackage()])),
    );

    const { result } = await renderLoaded();

    expect(result.current.annualDiscountPercentage).toBeUndefined();
    expect(result.current.rescueOffsetDiscountPercentage).toBeUndefined();
    expect(result.current.rescueLifetimeDiscountPercentage).toBeUndefined();
  });

  it("has no rescue lifetime discount without the Lifetime unlock of the default offering", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(
      standardOfferings({ rescueLifetime: rescueLifetimePackage() }),
    );

    const { result } = await renderLoaded();

    expect(result.current.rescueLifetimeOffer).toBeDefined();
    expect(result.current.rescueLifetimeDiscountPercentage).toBeUndefined();
  });

  it("reads as loading from the first frame until the offers arrive", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());

    const { result } = renderInPayments(() => useOfferings());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.annualOffer).toBeUndefined();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeDefined();
    expect(result.current.error).toBeNull();
  });

  it("stops loading and hands over the init error when the SDK never started", async () => {
    vi.mocked(purchases.isConfigured).mockResolvedValue(false);
    const { result } = renderInPayments(() => useOfferings());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toMatchObject({ code: "INIT_FAILED" });
    expect(purchases.getOfferings).not.toHaveBeenCalled();
  });

  it("fetches again on refetch and clears the error once it succeeds", async () => {
    vi.mocked(purchases.getOfferings)
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(standardOfferings());

    const { result } = renderInPayments(() => useOfferings());
    await waitFor(() => expect(result.current.error).toMatchObject({ code: "OFFERINGS_FAILED" }));

    act(() => result.current.refetch());

    await waitFor(() => expect(result.current.annualOffer).toBeDefined());
    expect(result.current.error).toBeNull();
    expect(purchases.getOfferings).toHaveBeenCalledTimes(2);
  });

  it("ignores a fetch that settles after a newer one", async () => {
    const stale = deferred<PurchasesOfferings>();
    vi.mocked(purchases.getOfferings)
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValueOnce(standardOfferings());
    let refetchKey = 1;

    const { rerender, result } = renderInPayments(() => useOfferings({ refetchKey }));
    await waitFor(() => expect(purchases.getOfferings).toHaveBeenCalledOnce());
    refetchKey = 2;
    rerender();
    await waitFor(() => expect(result.current.monthlyOffer).toBeDefined());

    await act(async () => stale.resolve(offerings(offering("default", [annualPackage()]))));

    expect(result.current.monthlyOffer).toBeDefined();
    expect(result.current.isLoading).toBe(false);
  });

  it("is loading while the fetch is in flight and settles after it", async () => {
    const fetch = deferred<PurchasesOfferings>();
    vi.mocked(purchases.getOfferings).mockReturnValue(fetch.promise);

    const { result } = renderInPayments(() => useOfferings());
    await waitFor(() => expect(result.current.isLoading).toBe(true));

    fetch.resolve(standardOfferings());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeDefined();
  });

  it("reports OFFERINGS_FAILED and leaves the offers undefined when the fetch fails", async () => {
    const onError = vi.fn();
    vi.mocked(purchases.getOfferings).mockRejectedValue(new Error("network"));

    const { result } = renderInPayments(() => useOfferings(), { callbacks: { onError } });

    await waitFor(() =>
      expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "offerings" }),
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.annualOffer).toBeUndefined();
    expect(result.current.error).toMatchObject({ code: "OFFERINGS_FAILED" });
  });

  it("fetches again when the refetch key changes", async () => {
    vi.mocked(purchases.getOfferings).mockResolvedValue(standardOfferings());
    let refetchKey = "2026-09-26";

    const { rerender, result } = renderInPayments(() => useOfferings({ refetchKey }));
    await waitFor(() => expect(result.current.annualOffer).toBeDefined());

    refetchKey = "2026-09-27";
    rerender();

    await waitFor(() => expect(purchases.getOfferings).toHaveBeenCalledTimes(2));
  });
});

/** `pack` at `price`, and at `price` a year. */
const pricedAt = (pack: PurchasesPackage, price: number): PurchasesPackage => ({
  ...pack,
  product: { ...pack.product, price, pricePerYear: price },
});

describe.each([
  {
    field: "annualDiscountPercentage" as const,
    offersAt: (price: number, cheaper: number) =>
      offerings(
        offering("default", [
          pricedAt(monthlyPackage(), price),
          pricedAt(annualPackage(), cheaper),
        ]),
      ),
  },
  {
    field: "rescueOffsetDiscountPercentage" as const,
    offersAt: (price: number, cheaper: number) =>
      offerings(
        offering("default", [pricedAt(annualPackage(), price)]),
        offering("rescue", [pricedAt(rescuePackage(), cheaper)]),
      ),
  },
  {
    field: "rescueLifetimeDiscountPercentage" as const,
    offersAt: (price: number, cheaper: number) =>
      standardOfferings({
        lifetime: pricedAt(lifetimePackage(), price),
        rescueLifetime: pricedAt(rescueLifetimePackage(), cheaper),
      }),
  },
])("useOfferings $field", ({ field, offersAt }) => {
  it.each([
    { price: 4, cheaper: 3.2, saving: "exactly 20%", percentage: 20 },
    { price: 14.95, cheaper: 11.96, saving: "exactly 20%", percentage: 20 },
    { price: 49.9, cheaper: 39.92, saving: "exactly 20%", percentage: 20 },
    { price: 100, cheaper: 80.1, saving: "19.9%", percentage: 19 },
    { price: 1999.99, cheaper: 1600, saving: "19.9996%", percentage: 19 },
  ])(
    "reads a saving of $saving, from $price to $cheaper, as $percentage",
    async ({ price, cheaper, percentage }) => {
      vi.mocked(purchases.getOfferings).mockResolvedValue(offersAt(price, cheaper));

      const { result } = await renderLoaded();

      expect(result.current[field]).toBe(percentage);
    },
  );
});

/** A load that never settles until the test resolves `answer`, on fake timers. */
async function renderSlow(lateAfterMs?: number) {
  const answer = deferred<PurchasesOfferings>();
  vi.mocked(purchases.getOfferings).mockReturnValue(answer.promise);
  vi.useFakeTimers({ toFake: ["setTimeout"] });
  const rendered = renderInPayments(() =>
    useOfferings(lateAfterMs === undefined ? undefined : { lateAfterMs }),
  );
  await act(async () => {});

  return { ...rendered, answer };
}

describe("useOfferings lateAfterMs", () => {
  it("turns late once a load has run that long without settling", async () => {
    const { result } = await renderSlow(3000);

    act(() => {
      vi.advanceTimersByTime(2999);
    });
    expect(result.current.isLate).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.isLate).toBe(true);
    expect(result.current.isLoading).toBe(true);
  });

  it("counts again from a refetch", async () => {
    const { result } = await renderSlow(3000);
    act(() => {
      vi.advanceTimersByTime(3000);
    });

    act(() => {
      result.current.refetch();
    });
    expect(result.current.isLate).toBe(false);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.isLate).toBe(true);
  });

  it("is never late once the load settles, nor without the option", async () => {
    const { result, answer } = await renderSlow(3000);
    await act(async () => {
      answer.resolve(standardOfferings());
    });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.isLate).toBe(false);

    const withoutOption = await renderSlow();
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(withoutOption.result.current.isLate).toBe(false);
  });
});
