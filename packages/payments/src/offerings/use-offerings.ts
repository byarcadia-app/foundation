import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { errors, type PaymentsError } from "#src/errors/errors.ts";
import type { PaymentsPurchases } from "#src/provider/config.ts";
import { usePaymentsInternals } from "#src/provider/internals.ts";
import { usePayments } from "#src/provider/use-payments.ts";

type UseOfferingsOptions = {
  refetchKey?: string | number;
  /** How long a load runs before `isLate` turns true, such as a price that never comes offline. */
  lateAfterMs?: number;
};

const hasFreeIntroPrice = (offer?: PurchasesPackage): offer is PurchasesPackage =>
  offer?.product.introPrice?.price === 0;

/**
 * The product identifiers whose free trial this person can still get. On iOS only the store knows
 * whether an intro offer was used; the SDK answers UNKNOWN elsewhere, so a free intro price decides.
 */
const findTrials = async (
  purchases: PaymentsPurchases,
  offers: (PurchasesPackage | undefined)[],
  onError: (error: PaymentsError) => void,
): Promise<Set<string>> => {
  const identifiers = offers.filter(hasFreeIntroPrice).map((offer) => offer.product.identifier);

  if (Platform.OS !== "ios" || identifiers.length === 0) {
    return new Set(identifiers);
  }

  try {
    const eligibility = await purchases.checkTrialOrIntroductoryPriceEligibility(identifiers);

    return new Set(
      identifiers.filter(
        (identifier) =>
          eligibility[identifier]?.status ===
          purchases.INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
      ),
    );
  } catch (cause) {
    onError(errors.TRIAL_ELIGIBILITY_FAILED(cause));

    return new Set();
  }
};

/** The share of `price` that `cheaper` saves, floored; undefined when either price is missing or `cheaper` is no less. */
const savingsPercentage = (
  price: number | null | undefined,
  cheaper: number | null | undefined,
): number | undefined => {
  if (!price || !cheaper || cheaper >= price) {
    return undefined;
  }

  const percentage = ((price - cheaper) / price) * 100;

  // From 4 to 3.2 divides to 19.999999999999996. Six decimals drop that noise and keep a real 19.9996.
  return Math.floor(Number(percentage.toFixed(6)));
};

const findPackage = (
  packages: PurchasesPackage[] | undefined,
  type: PurchasesPackage["packageType"],
): PurchasesPackage | undefined => packages?.find((pkg) => pkg.packageType === type);

type Offers = {
  monthlyOffer?: PurchasesPackage | undefined;
  annualOffer?: PurchasesPackage | undefined;
  lifetimeOffer?: PurchasesPackage | undefined;
  rescueOffer?: PurchasesPackage | undefined;
  rescueLifetimeOffer?: PurchasesPackage | undefined;
  monthlyHasTrial: boolean;
  annualHasTrial: boolean;
};

type UseOfferingsResult = {
  isLoading: boolean;
  /** A load has run `lateAfterMs` without settling; false without the option. */
  isLate: boolean;
  error: PaymentsError | null;
  refetch: () => void;
  monthlyOffer: PurchasesPackage | undefined;
  annualOffer: PurchasesPackage | undefined;
  /** The Lifetime unlock of the default offering. */
  lifetimeOffer: PurchasesPackage | undefined;
  /** The annual plan of the rescue offering. */
  rescueOffer: PurchasesPackage | undefined;
  /** The Lifetime unlock of the rescue offering. */
  rescueLifetimeOffer: PurchasesPackage | undefined;
  monthlyHasTrial: boolean;
  annualHasTrial: boolean;
  annualDiscountPercentage: number | undefined;
  rescueOffsetDiscountPercentage: number | undefined;
  /** How much `rescueLifetimeOffer` saves over `lifetimeOffer`, floored. */
  rescueLifetimeDiscountPercentage: number | undefined;
};

const NO_OFFERS: Offers = { monthlyHasTrial: false, annualHasTrial: false };

/**
 * The plans of the default and rescue offerings, whether this person can still get each free trial,
 * and the savings between plans. Loading from the first render until everything has arrived.
 */
export const useOfferings = (options?: UseOfferingsOptions): UseOfferingsResult => {
  const { purchases, offerings: offeringIds, onError } = usePaymentsInternals("useOfferings");
  const { isReady, initError } = usePayments();

  const [
    {
      monthlyOffer,
      annualOffer,
      lifetimeOffer,
      rescueOffer,
      rescueLifetimeOffer,
      monthlyHasTrial,
      annualHasTrial,
    },
    setOffers,
  ] = useState<Offers>(NO_OFFERS);
  // Starts true: until the SDK is ready and the first fetch settles, there is nothing to show yet.
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<PaymentsError | null>(null);
  const [attempt, setAttempt] = useState(0);
  // The load that ran past `lateAfterMs`: a refetch is a new load, which counts from zero.
  const load = `${attempt}:${options?.refetchKey ?? ""}`;
  const [lateLoad, setLateLoad] = useState<string | null>(null);
  const lateAfterMs = options?.lateAfterMs;

  useEffect(() => {
    if (lateAfterMs === undefined) {
      return;
    }

    const timer = setTimeout(() => {
      setLateLoad(load);
    }, lateAfterMs);

    return () => {
      clearTimeout(timer);
    };
  }, [load, lateAfterMs]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    let isCurrent = true;
    // A refetch shows as loading again before the request starts.
    // oxlint-disable-next-line react/set-state-in-effect
    setIsFetching(true);

    const loadOfferings = async () => {
      try {
        const offerings = await purchases.getOfferings();

        if (!isCurrent) {
          return;
        }

        const defaultPackages = offerings.all[offeringIds.default]?.availablePackages;
        const rescuePackages = offerings.all[offeringIds.rescue]?.availablePackages;

        const { MONTHLY, ANNUAL, LIFETIME } = purchases.PACKAGE_TYPE;
        const monthly = findPackage(defaultPackages, MONTHLY);
        const annual = findPackage(defaultPackages, ANNUAL);
        // A Lifetime unlock has no trial, so the store is never asked about one.
        const trials = await findTrials(purchases, [monthly, annual], onError);

        if (!isCurrent) {
          return;
        }

        setOffers({
          monthlyOffer: monthly,
          annualOffer: annual,
          lifetimeOffer: findPackage(defaultPackages, LIFETIME),
          rescueOffer: findPackage(rescuePackages, ANNUAL),
          rescueLifetimeOffer: findPackage(rescuePackages, LIFETIME),
          monthlyHasTrial: monthly !== undefined && trials.has(monthly.product.identifier),
          annualHasTrial: annual !== undefined && trials.has(annual.product.identifier),
        });
        setError(null);
      } catch (cause) {
        const failure = errors.OFFERINGS_FAILED(cause);
        onError(failure);

        if (isCurrent) {
          setError(failure);
        }
      } finally {
        if (isCurrent) {
          setIsFetching(false);
        }
      }
    };

    void loadOfferings();

    return () => {
      isCurrent = false;
    };
    // `refetchKey` and `attempt` are not read inside: a change to either is what triggers a refetch.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [isReady, purchases, offeringIds, onError, options?.refetchKey, attempt]);

  const refetch = useCallback(() => setAttempt((count) => count + 1), []);

  const annualDiscountPercentage = useMemo(
    () => savingsPercentage(monthlyOffer?.product.pricePerYear, annualOffer?.product.pricePerYear),
    [monthlyOffer, annualOffer],
  );

  const rescueOffsetDiscountPercentage = useMemo(
    () => savingsPercentage(annualOffer?.product.pricePerYear, rescueOffer?.product.pricePerYear),
    [rescueOffer, annualOffer],
  );

  const rescueLifetimeDiscountPercentage = useMemo(
    () => savingsPercentage(lifetimeOffer?.product.price, rescueLifetimeOffer?.product.price),
    [lifetimeOffer, rescueLifetimeOffer],
  );

  // A provider that failed to start never becomes ready, so it must not leave the caller waiting.
  const isLoading = initError ? false : isFetching;

  return {
    isLoading,
    isLate: isLoading && lateLoad === load,
    error: initError ?? error,
    refetch,
    monthlyOffer,
    annualOffer,
    lifetimeOffer,
    rescueOffer,
    rescueLifetimeOffer,
    monthlyHasTrial,
    annualHasTrial,
    annualDiscountPercentage,
    rescueOffsetDiscountPercentage,
    rescueLifetimeDiscountPercentage,
  };
};
