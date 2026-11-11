import { useState } from "react";
import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { usePaymentsInternals } from "#src/provider/internals.ts";
import type { PaymentsEventMap, PurchaseOutcome, RestoreOutcome } from "#src/types.ts";

import { usePurchaseFlow } from "./use-purchase-flow.ts";

type SubscriptionType = "monthly" | "annual";

type SharedPaywallOptions = {
  onClose?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
};

/** The main paywall: a monthly and an annual plan to pick from. */
export type MainPaywallOptions = {
  variant: "main";
  monthlyOffer?: PurchasesPackage | undefined;
  annualOffer?: PurchasesPackage | undefined;
} & SharedPaywallOptions;

/** The rescue paywall: one discounted package. */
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
 * Drives a paywall: purchase, restore, close and legal links. `variant: "main"` adds the chosen
 * plan, `"rescue"` sells its single package. A purchase and a restore resolve the outcome of
 * `usePurchaseFlow`; a purchase with no offer for the chosen plan resolves `"failed"` and does nothing else.
 */
export function usePaywall(options: MainPaywallOptions): MainPaywallResult;
export function usePaywall(options: RescuePaywallOptions): PaywallActions;
export function usePaywall(
  options: MainPaywallOptions | RescuePaywallOptions,
): MainPaywallResult | PaywallActions {
  const { onClose, termsUrl, privacyUrl } = options;
  const isRescue = options.variant === "rescue";
  const { onTrackEvent } = usePaymentsInternals("usePaywall");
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
      return options.rescueOffer ? purchase(options.rescueOffer, "rescue") : "failed";
    }

    if (!options.monthlyOffer || !options.annualOffer) {
      return "failed";
    }

    return purchase(
      subscriptionType === "monthly" ? options.monthlyOffer : options.annualOffer,
      subscriptionType,
    );
  };

  const handleClosePress = () => {
    onTrackEvent("paywall_close_button_pressed", screen);
    onClose?.();
  };

  const handleTermsPress = () => {
    onTrackEvent("paywall_terms_pressed", screen);
    if (termsUrl) {
      void Linking.openURL(termsUrl);
    }
  };

  const handlePrivacyPress = () => {
    onTrackEvent("paywall_privacy_pressed", screen);
    if (privacyUrl) {
      void Linking.openURL(privacyUrl);
    }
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
