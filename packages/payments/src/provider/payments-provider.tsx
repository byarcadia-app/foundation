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

const hasCode = (error: unknown, code: string): error is { code: string } =>
  typeof error === "object" && error !== null && "code" in error && error.code === code;

/** A later task hands the error to React Native's global handler, and Sentry with it (ADR 0007). */
const rethrowLater = (cause: unknown): void => {
  setTimeout(() => {
    throw cause;
  }, 0);
};

export type PaymentsContextValue = {
  isPro: boolean;
  isInTrial: boolean;
  /** The entitlement has no end date: a Lifetime unlock. Always false while `devOverride` stands in. */
  isLifetime: boolean;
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
  // A purchase resolved `"pending"`: the entitlement that arrives next is its approval.
  const awaitsApproval = useRef(false);

  // The SDK listener and the actions read these through a ref, so a new callbacks object or
  // entitlement name never starts the provider again.
  const latest = useRef({ entitlementName, callbacks });
  useLayoutEffect(() => {
    latest.current = { entitlementName, callbacks };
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

      if (newIsPro && awaitsApproval.current) {
        awaitsApproval.current = false;
        callApp("purchaseApproved", () => {
          latest.current.callbacks?.onPurchaseApproved?.();
        });
      }
    },
    [update, callApp],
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
      const isGranted = info.entitlements.active[latest.current.entitlementName] !== undefined;

      // An entitlement the action brings answers the person, not an approval. Without it, the
      // purchase that waits still does.
      if (isGranted) {
        awaitsApproval.current = false;
      }
      updateCustomerInformation(info);

      return isGranted;
    },
    [updateCustomerInformation],
  );

  const purchase = useCallback(
    async (pack: PurchasesPackage): Promise<Exclude<PurchaseOutcome, "busy">> => {
      let result: MakePurchaseResult;

      try {
        result = await purchases.purchasePackage(pack);
      } catch (error: unknown) {
        if (hasCode(error, purchases.PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR)) {
          return "cancelled";
        }
        if (hasCode(error, purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR)) {
          awaitsApproval.current = true;
          return "pending";
        }

        onError(errors.PURCHASE_FAILED(error, pack));

        return "failed";
      }

      if (!applyAnswer(result.customerInfo)) {
        onError(errors.PURCHASE_NOT_ENTITLED(pack));

        return "failed";
      }

      return "purchased";
    },
    [purchases, applyAnswer, onError],
  );

  const restore = useCallback(async (): Promise<Exclude<RestoreOutcome, "busy">> => {
    let info: CustomerInfo;

    try {
      info = await purchases.restorePurchases();
    } catch (error) {
      onError(errors.RESTORE_FAILED(error));

      return "failed";
    }

    return applyAnswer(info) ? "restored" : "nothingFound";
  }, [purchases, applyAnswer, onError]);

  const [pending, setPending] = useState<PendingAction | null>(null);
  // A ref as well as state: two taps in one frame both run before `pending` renders.
  const inFlight = useRef(false);

  const runExclusive = useCallback(
    async <Outcome,>(kind: PendingAction, action: () => Promise<Outcome>) => {
      if (inFlight.current) {
        return "busy" as const;
      }

      inFlight.current = true;
      setPending(kind);

      try {
        return await action();
      } finally {
        inFlight.current = false;
        setPending(null);
      }
    },
    [],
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

  const value = useMemo<PaymentsContextValue>(
    () => ({
      isPro: override ?? state.isPro,
      isInTrial: isStoreAnswer && state.isInTrial,
      isLifetime: isStoreAnswer && state.isPro && state.expirationDate === null,
      isReady: state.isReady,
      isCustomerInfoLoaded: !isStoreAnswer || state.isCustomerInfoLoaded,
      expirationDate: isStoreAnswer ? state.expirationDate : null,
      willRenew: isStoreAnswer ? state.willRenew : null,
      initError: state.initError,
      customerInfoError: state.customerInfoError,
      managementURL: state.managementURL,
    }),
    [override, isStoreAnswer, state],
  );

  return (
    <PaymentsInternalsContext.Provider value={internals}>
      <PaymentsContext.Provider value={value}>{children}</PaymentsContext.Provider>
    </PaymentsInternalsContext.Provider>
  );
};
