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
import Purchases, {
  type CustomerInfo,
  PURCHASES_ERROR_CODE,
  type PurchasesPackage,
} from "react-native-purchases";

import { errors, type PaymentsError } from "#src/errors.ts";
import { defaultTranslations } from "#src/translations.ts";
import type { PaymentsConfig, PaymentsEvent } from "#src/types.ts";

const isCancellation = (
  error: unknown,
): error is { code: PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR } =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;

export interface PaymentsContextValue {
  isPro: boolean;
  isInTrial: boolean;
  /** The SDK is configured. Says nothing yet about the person's entitlement. */
  isReady: boolean;
  /** Customer info has arrived, so `isPro` and `isInTrial` are known. */
  isCustomerInfoLoaded: boolean;
  /** When the entitlement ends, in ISO 8601 — the trial's end while in a trial. */
  expirationDate: string | null;
  /** Whether the entitlement renews: false once a trial or subscription is cancelled; null without one. */
  willRenew: boolean | null;
  /** The `INIT_FAILED` error when the SDK could not start; `isReady` then stays false. */
  initError: PaymentsError | null;
  /** The `CUSTOMER_INFO_FAILED` error of the start-up read, such as offline with no cache; null once customer info arrives. */
  customerInfoError: PaymentsError | null;
  managementURL: string | null;
  /** `true` on success, `false` on a failure, `undefined` when the person cancelled. */
  purchasePackage: (pack: PurchasesPackage) => Promise<boolean | undefined>;
  restorePurchases: () => Promise<boolean>;
  translations: typeof defaultTranslations;
  onTrackEvent?: (...event: PaymentsEvent<string>) => void;
  onError?: (error: PaymentsError) => void;
  offeringsConfig: { default: string; rescue: string };
}

export const PaymentsContext: Context<PaymentsContextValue | null> =
  createContext<PaymentsContextValue | null>(null);

interface PaymentsProviderProps<Source extends string> extends PaymentsConfig<Source> {
  children: ReactNode;
}

/**
 * Reads the person's customer info once the app has configured RevenueCat, and shares entitlement
 * state with every hook of this Package below it. `Source` is the union the app gives `useRestore`.
 */
export const PaymentsProvider = <Source extends string = never>({
  children,
  entitlementName,
  devOverride,
  offerings,
  callbacks,
  translations: translationOverrides,
}: PaymentsProviderProps<Source>): JSX.Element => {
  const [isReady, setIsReady] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [isInTrial, setIsInTrial] = useState(false);
  const [isCustomerInfoLoaded, setIsCustomerInfoLoaded] = useState(false);
  const [expirationDate, setExpirationDate] = useState<string | null>(null);
  const [willRenew, setWillRenew] = useState<boolean | null>(null);
  const [initError, setInitError] = useState<PaymentsError | null>(null);
  const [customerInfoError, setCustomerInfoError] = useState<PaymentsError | null>(null);
  const [managementURL, setManagementURL] = useState<string | null>(null);

  // Bumped on every customer info applied, so the start-up read can tell it was overtaken.
  const customerInfoVersion = useRef(0);

  // The SDK listener and the actions read these through a ref, so a new callbacks object or
  // entitlement name never starts the provider again.
  const latest = useRef({ entitlementName, callbacks });
  useLayoutEffect(() => {
    latest.current = { entitlementName, callbacks };
  });

  const onTrackEvent = useCallback((...event: PaymentsEvent<string>) => {
    // SAFETY: a source comes from a paywall, or from a `useRestore` call the app types with the
    // same `Source` union it gives this provider.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    latest.current.callbacks?.onTrackEvent?.(...(event as PaymentsEvent<Source>));
  }, []);

  const onError = useCallback((error: PaymentsError) => {
    latest.current.callbacks?.onError?.(error);
  }, []);

  const translations = useMemo(
    () => ({
      ...defaultTranslations,
      ...translationOverrides,
      purchaseError: {
        ...defaultTranslations.purchaseError,
        ...translationOverrides?.purchaseError,
      },
      restoreError: {
        ...defaultTranslations.restoreError,
        ...translationOverrides?.restoreError,
      },
    }),
    [translationOverrides],
  );

  const offeringsConfig = useMemo(
    () => ({
      default: offerings?.default ?? "default",
      rescue: offerings?.rescue ?? "rescue",
    }),
    [offerings?.default, offerings?.rescue],
  );

  const updateCustomerInformation = useCallback((customerInfo: CustomerInfo) => {
    const entitlement = customerInfo?.entitlements.active?.[latest.current.entitlementName];

    const newIsPro = entitlement !== undefined;
    const newIsInTrial = entitlement?.periodType === "TRIAL";
    const newExpirationDate = entitlement?.expirationDate ?? null;

    customerInfoVersion.current += 1;
    setIsPro(newIsPro);
    setIsInTrial(newIsInTrial);
    setExpirationDate(newExpirationDate);
    setWillRenew(entitlement?.willRenew ?? null);
    setIsCustomerInfoLoaded(true);
    setCustomerInfoError(null);
    setManagementURL(customerInfo.managementURL);

    latest.current.callbacks?.onCustomerInfoUpdated?.(customerInfo, {
      isPro: newIsPro,
      isInTrial: newIsInTrial,
      expirationDate: newExpirationDate,
    });
  }, []);

  useEffect(() => {
    let isActive = true;

    const customerInfoUpdateListener = (info: CustomerInfo) => {
      updateCustomerInformation(info);
    };

    const failInit = (error: PaymentsError) => {
      setInitError(error);
      onError(error);
    };

    const init = async () => {
      try {
        const isConfigured = await Purchases.isConfigured();

        // Unmounted while the check ran: a later run owns the listener.
        if (!isActive) {
          return;
        }

        if (!isConfigured) {
          failInit(
            errors.INIT_FAILED(
              new Error("Payments: call Purchases.configure before rendering PaymentsProvider."),
            ),
          );
          return;
        }

        Purchases.addCustomerInfoUpdateListener(customerInfoUpdateListener);

        setInitError(null);
        setIsReady(true);
      } catch (error) {
        if (isActive) {
          failInit(errors.INIT_FAILED(error));
        }
        return;
      }

      const version = customerInfoVersion.current;

      try {
        const customerInfo = await Purchases.getCustomerInfo();

        if (isActive && customerInfoVersion.current === version) {
          updateCustomerInformation(customerInfo);
        }
      } catch (error) {
        if (!isActive) {
          return;
        }

        const failure = errors.CUSTOMER_INFO_FAILED(error);

        if (customerInfoVersion.current === version) {
          setCustomerInfoError(failure);
        }
        onError(failure);
      }
    };

    void init();

    return () => {
      isActive = false;
      Purchases.removeCustomerInfoUpdateListener(customerInfoUpdateListener);
    };
  }, [updateCustomerInformation, onError]);

  const purchasePackage = useCallback(
    async (pack: PurchasesPackage): Promise<boolean | undefined> => {
      try {
        const result = await Purchases.purchasePackage(pack);
        updateCustomerInformation(result.customerInfo);

        return (
          result.customerInfo.entitlements.active?.[latest.current.entitlementName] !== undefined
        );
      } catch (error: unknown) {
        // `undefined` is reserved for a cancel, so callers can tell it from a failure.
        if (isCancellation(error)) {
          return undefined;
        }

        onError(errors.PURCHASE_FAILED(error, pack));

        return false;
      }
    },
    [updateCustomerInformation, onError],
  );

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    try {
      const customerInfo = await Purchases.restorePurchases();
      updateCustomerInformation(customerInfo);

      return customerInfo.entitlements.active?.[latest.current.entitlementName] !== undefined;
    } catch (error) {
      onError(errors.RESTORE_FAILED(error));

      return false;
    }
  }, [updateCustomerInformation, onError]);

  // Read here, not by the app, so an override left in place never grants Pro in a Release build.
  const override = __DEV__ ? devOverride : undefined;
  const isStoreAnswer = override === undefined;

  const value = useMemo<PaymentsContextValue>(
    () => ({
      isPro: override ?? isPro,
      isInTrial: isStoreAnswer && isInTrial,
      isReady,
      isCustomerInfoLoaded: !isStoreAnswer || isCustomerInfoLoaded,
      expirationDate: isStoreAnswer ? expirationDate : null,
      willRenew: isStoreAnswer ? willRenew : null,
      initError,
      customerInfoError,
      managementURL,
      purchasePackage,
      restorePurchases,
      translations,
      onTrackEvent,
      onError,
      offeringsConfig,
    }),
    [
      override,
      isStoreAnswer,
      isPro,
      isInTrial,
      isReady,
      isCustomerInfoLoaded,
      expirationDate,
      willRenew,
      initError,
      customerInfoError,
      managementURL,
      purchasePackage,
      restorePurchases,
      translations,
      onTrackEvent,
      onError,
      offeringsConfig,
    ],
  );

  return <PaymentsContext.Provider value={value}>{children}</PaymentsContext.Provider>;
};
