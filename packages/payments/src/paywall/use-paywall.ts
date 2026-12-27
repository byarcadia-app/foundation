import { useState } from "react";
import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import type { PaymentsEventMap } from "#src/events/events.ts";
import { usePaymentsInternals } from "#src/provider/internals.ts";
import { usePurchaseFlow } from "#src/purchase-flow/use-purchase-flow.ts";
import type { PurchaseOutcome, RestoreOutcome } from "#src/purchase-flow/use-purchase-flow.ts";

type SubscriptionType = "monthly" | "annual";

type SharedPaywallOptions = {
  onClose?: () => void;
  /** The Terms of Use: Apple wants both links in an app that sells a subscription. */
  termsUrl: string;
  /** The Privacy Policy. */
  privacyUrl: string;
};

/** The main paywall: a monthly and an annual plan to pick from. */
export type MainPaywallOptions = {
  variant: "main";
  monthlyOffer?: PurchasesPackage | undefined;
  annualOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;

/**
 * The rescue paywall: one discounted package, `rescueOffer` or `rescueLifetimeOffer` of
 * `useOfferings`. Its package type names the plan the purchase events carry.
 */
export type RescuePaywallOptions = {
  variant: "rescue";
  rescueOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;

type PaywallActions = {
  isPurchasing: boolean;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<RestoreOutcome>;
  handlePurchasePackage: () => Promise<PurchaseOutcome>;
};

type MainPaywallResult = {
  subscriptionType: SubscriptionType;
  handleSubscriptionTypeChange: (type: SubscriptionType) => void;
} & PaywallActions;

/**
 * Drives a paywall: purchase, restore, close and legal links. `variant: "main"` adds the chosen plan,
 * monthly or annual; `"rescue"` sells its one package, annual or lifetime. A purchase or restore
 * resolves `usePurchaseFlow`'s outcome; with no offer for the chosen plan it resolves `"failed"`.
 */
export function usePaywall(options: MainPaywallOptions): MainPaywallResult;
export function usePaywall(options: RescuePaywallOptions): PaywallActions;
export function usePaywall(
  options: MainPaywallOptions | RescuePaywallOptions,
): MainPaywallResult | PaywallActions {
  const { onClose, termsUrl, privacyUrl } = options;
  const isRescue = options.variant === "rescue";
  const { onTrackEvent, purchases } = usePaymentsInternals("usePaywall");
  const { purchase, restore, pending } = usePurchaseFlow<"paywall" | "rescue_paywall">(
    isRescue ? "rescue_paywall" : "paywall",
  );

  const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>("annual");

  const screen: PaymentsEventMap["paywall_close_button_pressed"] = { is_rescue_offer: isRescue };

  const handleSubscriptionTypeChange = (type: SubscriptionType) => {
    onTrackEvent("paywall_subscription_type_changed", { type });
    setSubscriptionType(type);
  };

  const handleRestorePurchases = restore;

  const handlePurchasePackage = async (): Promise<PurchaseOutcome> => {
    if (options.variant === "rescue") {
      const { rescueOffer } = options;

      if (!rescueOffer) {
        return "failed";
      }

      const isLifetime = rescueOffer.packageType === purchases.PACKAGE_TYPE.LIFETIME;

      return purchase(rescueOffer, isLifetime ? "rescue_lifetime" : "rescue");
    }

    const offer = subscriptionType === "monthly" ? options.monthlyOffer : options.annualOffer;

    return offer ? purchase(offer, subscriptionType) : "failed";
  };

  const handleClosePress = () => {
    onTrackEvent("paywall_close_button_pressed", screen);
    onClose?.();
  };

  const handleTermsPress = () => {
    onTrackEvent("paywall_terms_pressed", screen);
    void Linking.openURL(termsUrl);
  };

  const handlePrivacyPress = () => {
    onTrackEvent("paywall_privacy_pressed", screen);
    void Linking.openURL(privacyUrl);
  };

  const actions: PaywallActions = {
    isPurchasing: pending !== null,
    handleTermsPress,
    handlePrivacyPress,
    handleClosePress,
    handleRestorePurchases,
    handlePurchasePackage,
  };

  return isRescue ? actions : { ...actions, subscriptionType, handleSubscriptionTypeChange };
}
