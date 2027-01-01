import {
  type Context,
  createContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type ReactNode,
} from "react";
import type { CustomerInfo, MakePurchaseResult, PurchasesPackage } from "react-native-purchases";

import {
  errors,
  operations,
  type PaymentsError,
  type PaymentsOperation,
} from "#src/errors/errors.ts";
import type { PaymentsEvent } from "#src/events/events.ts";
import type { PurchaseOutcome, RestoreOutcome } from "#src/purchase-flow/use-purchase-flow.ts";

import type { PaymentsConfig } from "./config.ts";
import {
  PaymentsInternalsContext,
  type PaymentsInternals,
  type PendingAction,
} from "./internals.ts";
import { holdsProduct } from "./pending-purchase.ts";
import { usePendingPurchase } from "./use-pending-purchase.ts";

const hasCode = (error: unknown, code: string): error is { code: string } =>
  typeof error === "object" && error !== null && "code" in error && error.code === code;

/** A later task hands the error to React Native's global handler, and Sentry with it (ADR 0007). */
const rethrowLater = (cause: unknown): void => {
  setTimeout(() => {
    throw cause;
  }, 0);
};

/**
 * What the Package knows of the entitlement. `"inactive"` is RevenueCat's answer that this person
 * has none. `"loading"`: the start-up read still runs. `"unknown"`: that read failed or the SDK
 * never started, so the person may have bought; a restore can still answer.
 */
export type EntitlementStatus = "loading" | "active" | "inactive" | "unknown";

export type PaymentsContextValue = {
  isPro: boolean;
  isInTrial: boolean;
  /** The entitlement has no end date: a Lifetime unlock. Always false while `devOverride` stands in. */
  isLifetime: boolean;
  /** Gate a feature on it: it tells a person who has not bought from one not known yet. */
  entitlementStatus: EntitlementStatus;
  /** The SDK is configured. Says nothing yet about the person's entitlement. */
  isReady: boolean;
  /** Customer info has arrived, so `isPro` and `isInTrial` are known. */
  isCustomerInfoLoaded: boolean;
  /**
   * When the entitlement ends, in ISO 8601: the trial's end while in a trial. Null without the
   * entitlement, and null with it when it has no end date, a Lifetime unlock.
   */
  expirationDate: string | null;
  /**
   * Whether the entitlement renews: false once a trial or subscription is cancelled; null without
   * one. It does not tell a Lifetime unlock apart: read `isLifetime`.
   */
  willRenew: boolean | null;
  /** The `INIT_FAILED` error when the SDK could not start; `isReady` then stays false. */
  initError: PaymentsError | null;
  /** The `CUSTOMER_INFO_FAILED` error of the start-up read, such as offline with no cache; null once customer info arrives. */
  customerInfoError: PaymentsError | null;
  managementURL: string | null;
};

export const PaymentsContext: Context<PaymentsContextValue | null> =
  createContext<PaymentsContextValue | null>(null);

type ProviderState = {
  isReady: boolean;
  isPro: boolean;
  isInTrial: boolean;
  isCustomerInfoLoaded: boolean;
  expirationDate: string | null;
  willRenew: boolean | null;
  initError: PaymentsError | null;
  customerInfoError: PaymentsError | null;
  managementURL: string | null;
};

const INITIAL_STATE: ProviderState = {
  isReady: false,
  isPro: false,
  isInTrial: false,
  isCustomerInfoLoaded: false,
  expirationDate: null,
  willRenew: null,
  initError: null,
  customerInfoError: null,
  managementURL: null,
};

const entitlementStatusOf = ({
  isCustomerInfoLoaded,
  isPro,
  initError,
  customerInfoError,
}: Pick<
  ProviderState,
  "isCustomerInfoLoaded" | "isPro" | "initError" | "customerInfoError"
>): EntitlementStatus => {
  if (isCustomerInfoLoaded) {
    return isPro ? "active" : "inactive";
  }

  return initError === null && customerInfoError === null ? "loading" : "unknown";
};

type PaymentsProviderProps<Source extends string> = {
  children: ReactNode;
} & PaymentsConfig<Source>;

/**
 * Reads the person's customer info from `purchases` once the app has configured RevenueCat, and
 * shares entitlement state with every hook of this Package below it. `Source` is the union the app gives `usePurchaseFlow`.
 */
export const PaymentsProvider = <Source extends string = never>({
  children,
  purchases,
  entitlementName,
  devOverride,
  offerings,
  pendingPurchaseStorage,
  callbacks,
}: PaymentsProviderProps<Source>): JSX.Element => {
  const [state, setState] = useState<ProviderState>(INITIAL_STATE);
  const update = useCallback((patch: Partial<ProviderState>) => {
    setState((current) => {
      // An update that changes nothing keeps the state, so consumers do not render again.
      const next = { ...current, ...patch };
      const before = Object.values(current);
      const isSame = Object.values(next).every((value, index) => Object.is(value, before[index]));

      return isSame ? current : next;
    });
  }, []);

  // Bumped on every customer info applied, so the start-up read can tell it was overtaken.
  const customerInfoVersion = useRef(0);
  const latestInfo = useRef<CustomerInfo | null>(null);
  // A ref as well as `pending`: two taps in one frame both run before the state renders.
  const inFlight = useRef(false);

  // The SDK listener and the actions read these through a ref, so a new callbacks object or
  // entitlement name never starts the provider again.
  const latest = useRef({ entitlementName, pendingPurchaseStorage, callbacks });
  useLayoutEffect(() => {
    latest.current = { entitlementName, pendingPurchaseStorage, callbacks };
  });

  const report = useCallback((cause: unknown, operation: PaymentsOperation) => {
    try {
      latest.current.callbacks?.onError?.(cause, { operation });
    } catch (thrown) {
      // A broken `onError` has no one to report to, and the store's outcome stays as it is.
      rethrowLater(thrown);
    }
  }, []);

  const callApp = useCallback(
    (operation: PaymentsOperation, call: () => void) => {
      try {
        call();
      } catch (cause) {
        // With no `onError` the app's own bug still reaches the global handler, never dropped.
        if (latest.current.callbacks?.onError === undefined) {
          rethrowLater(cause);
          return;
        }
        report(cause, operation);
      }
    },
    [report],
  );

  const approval = usePendingPurchase(latest, callApp);

  const onTrackEvent = useCallback(
    (...event: PaymentsEvent<string>) => {
      callApp("trackEvent", () => {
        // SAFETY: a source comes from a paywall, or from a `usePurchaseFlow` call the app types with the
        // same `Source` union it gives this provider.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        latest.current.callbacks?.onTrackEvent?.(...(event as PaymentsEvent<Source>));
      });
    },
    [callApp],
  );

  const onError = useCallback(
    (error: PaymentsError) => {
      report(error.cause, operations[error.code]);
    },
    [report],
  );

  const updateCustomerInformation = useCallback(
    (customerInfo: CustomerInfo) => {
      const entitlement = customerInfo.entitlements.active[latest.current.entitlementName];

      const newIsPro = entitlement !== undefined;
      const newIsInTrial = entitlement?.periodType === "TRIAL";
      const newExpirationDate = entitlement?.expirationDate ?? null;

      customerInfoVersion.current += 1;
      latestInfo.current = customerInfo;
      update({
        isPro: newIsPro,
        isInTrial: newIsInTrial,
        expirationDate: newExpirationDate,
        willRenew: entitlement?.willRenew ?? null,
        isCustomerInfoLoaded: true,
        customerInfoError: null,
        managementURL: customerInfo.managementURL,
      });

      // The state is written first: whatever the app's callback does, the store's answer stands.
      callApp("customerInfoUpdated", () => {
        latest.current.callbacks?.onCustomerInfoUpdated?.(customerInfo, {
          isPro: newIsPro,
          isInTrial: newIsInTrial,
          expirationDate: newExpirationDate,
        });
      });

      // The SDK may report a purchase here before the action that made it resolves: `endAction`
      // settles the approval once the outcome is known.
      if (!inFlight.current) {
        approval.settle(customerInfo);
      }
    },
    [update, callApp, approval],
  );

  useEffect(() => {
    // A field the cleanup flips, not a `let` it reassigns: `react/immutability` reports reassigning
    // a local of an effect that reads a ref.
    const run = { isActive: true };

    const customerInfoUpdateListener = (info: CustomerInfo) => {
      updateCustomerInformation(info);
    };

    const failInit = (error: PaymentsError) => {
      update({ initError: error });
      onError(error);
    };

    const init = async () => {
      try {
        const isConfigured = await purchases.isConfigured();

        // Unmounted while the check ran: a later run owns the listener.
        if (!run.isActive) {
          return;
        }

        if (!isConfigured) {
          failInit(
            errors.INIT_FAILED(
              new Error("Payments: configure the SDK before rendering PaymentsProvider."),
            ),
          );
          return;
        }

        purchases.addCustomerInfoUpdateListener(customerInfoUpdateListener);

        update({ initError: null, isReady: true });
      } catch (error) {
        if (run.isActive) {
          failInit(errors.INIT_FAILED(error));
        }
        return;
      }

      const version = customerInfoVersion.current;

      try {
        const customerInfo = await purchases.getCustomerInfo();

        if (run.isActive && customerInfoVersion.current === version) {
          updateCustomerInformation(customerInfo);
        }
      } catch (error) {
        if (!run.isActive) {
          return;
        }

        const failure = errors.CUSTOMER_INFO_FAILED(error);

        if (customerInfoVersion.current === version) {
          update({ customerInfoError: failure });
        }
        onError(failure);
      }
    };

    void init();

    return () => {
      run.isActive = false;
      purchases.removeCustomerInfoUpdateListener(customerInfoUpdateListener);
    };
  }, [purchases, updateCustomerInformation, update, onError]);

  /** Applies the store's answer to a purchase or a restore; true when it grants the entitlement. */
  const applyAnswer = useCallback(
    (info: CustomerInfo): boolean => {
      updateCustomerInformation(info);

      return info.entitlements.active[latest.current.entitlementName] !== undefined;
    },
    [updateCustomerInformation],
  );

  const purchase = useCallback(
    async (pack: PurchasesPackage): Promise<Exclude<PurchaseOutcome, "busy">> => {
      const { identifier: productIdentifier } = pack.product;
      const askedAt = Date.now();
      let result: MakePurchaseResult;

      try {
        result = await purchases.purchasePackage(pack);
      } catch (error: unknown) {
        if (hasCode(error, purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR)) {
          return "cancelled";
        }
        if (hasCode(error, purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR)) {
          approval.start({ productIdentifier, askedAt });
          return "pending";
        }

        onError(errors.PURCHASE_FAILED(error, pack));

        return "failed";
      }

      const isGranted = applyAnswer(result.customerInfo);
      approval.endFor((awaited) => awaited === productIdentifier);

      if (!isGranted) {
        onError(errors.PURCHASE_NOT_ENTITLED(pack));

        return "failed";
      }

      return "purchased";
    },
    [purchases, approval, applyAnswer, onError],
  );

  const restore = useCallback(async (): Promise<Exclude<RestoreOutcome, "busy">> => {
    let info: CustomerInfo;

    try {
      info = await purchases.restorePurchases();
    } catch (error) {
      onError(errors.RESTORE_FAILED(error));

      return "failed";
    }

    const isGranted = applyAnswer(info);
    approval.endFor((awaited) => holdsProduct(info, awaited));

    return isGranted ? "restored" : "nothingFound";
  }, [purchases, approval, applyAnswer, onError]);

  const [pending, setPending] = useState<PendingAction | null>(null);

  const endAction = useCallback(() => {
    inFlight.current = false;
    setPending(null);

    if (latestInfo.current !== null) {
      approval.settle(latestInfo.current);
    }
  }, [approval]);

  const runExclusive = useCallback(
    async <Outcome,>(kind: PendingAction, action: () => Promise<Outcome>) => {
      if (inFlight.current) {
        return "busy" as const;
      }

      inFlight.current = true;
      setPending(kind);

      return action().finally(endAction);
    },
    [endAction],
  );

  const defaultOffering = offerings?.default ?? "default";
  const rescueOffering = offerings?.rescue ?? "rescue";
  const internals = useMemo<PaymentsInternals>(
    () => ({
      onTrackEvent,
      onError,
      offerings: { default: defaultOffering, rescue: rescueOffering },
      pending,
      runExclusive,
      purchase,
      restore,
      purchases,
    }),
    [
      purchases,
      onTrackEvent,
      onError,
      defaultOffering,
      rescueOffering,
      pending,
      runExclusive,
      purchase,
      restore,
    ],
  );

  // Read here, not by the app, so an override left in place never grants Pro in a Release build.
  const override = __DEV__ ? devOverride : undefined;
  const isStoreAnswer = override === undefined;

  const isPro = override ?? state.isPro;
  const isCustomerInfoLoaded = !isStoreAnswer || state.isCustomerInfoLoaded;

  const value = useMemo<PaymentsContextValue>(
    () => ({
      isPro,
      isInTrial: isStoreAnswer && state.isInTrial,
      isLifetime: isStoreAnswer && state.isPro && state.expirationDate === null,
      entitlementStatus: entitlementStatusOf({ ...state, isPro, isCustomerInfoLoaded }),
      isReady: state.isReady,
      isCustomerInfoLoaded,
      expirationDate: isStoreAnswer ? state.expirationDate : null,
      willRenew: isStoreAnswer ? state.willRenew : null,
      initError: state.initError,
      customerInfoError: state.customerInfoError,
      managementURL: state.managementURL,
    }),
    [isPro, isCustomerInfoLoaded, isStoreAnswer, state],
  );

  return (
    <PaymentsInternalsContext.Provider value={internals}>
      <PaymentsContext.Provider value={value}>{children}</PaymentsContext.Provider>
    </PaymentsInternalsContext.Provider>
  );
};
