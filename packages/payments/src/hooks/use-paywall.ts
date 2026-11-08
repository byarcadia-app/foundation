import { useState } from "react";
import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { useOneAtATime } from "#src/hooks/use-one-at-a-time.ts";
import { useRestoreAction } from "#src/hooks/use-restore.ts";
import { usePaymentsInternals } from "#src/provider/internals.ts";
import { usePayments } from "#src/provider/use-payments.ts";
import type { PaymentsEventMap } from "#src/types.ts";

type SubscriptionType = "monthly" | "annual";

interface SharedPaywallOptions {
  onClose?: () => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
}

/** The main paywall: a monthly and an annual plan to pick from. */
export interface MainPaywallOptions extends SharedPaywallOptions {
  variant: "main";
  monthlyOffer?: PurchasesPackage;
  annualOffer?: PurchasesPackage;
  onPurchaseSuccess?: (subscriptionType: SubscriptionType) => void;
}

/** The rescue paywall: one discounted package. */
export interface RescuePaywallOptions extends SharedPaywallOptions {
  variant: "rescue";
  rescueOffer?: PurchasesPackage;
  onPurchaseSuccess?: () => void;
}

interface PaywallActions {
  isPurchasing: boolean;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<void>;
  handlePurchasePackage: () => Promise<void>;
}

interface MainPaywallResult extends PaywallActions {
  subscriptionType: SubscriptionType;
  handleSubscriptionTypeChange: (type: SubscriptionType) => void;
}

/**
 * Drives a paywall: purchase, restore, close and legal links. `variant: "main"` adds the chosen
 * plan, `"rescue"` sells its single package. A cancelled purchase is tracked as
 * `paywall_purchase_cancelled` and calls no failure callback.
 */
export function usePaywall(options: MainPaywallOptions): MainPaywallResult;
export function usePaywall(options: RescuePaywallOptions): PaywallActions;
export function usePaywall(
  options: MainPaywallOptions | RescuePaywallOptions,
): MainPaywallResult | PaywallActions {
  const { onClose, onPurchaseFailed, termsUrl, privacyUrl } = options;
  const isRescue = options.variant === "rescue";
  const { purchasePackage } = usePayments();
  const { onTrackEvent } = usePaymentsInternals();
  const restore = useRestoreAction<"paywall" | "rescue_paywall">({
    source: isRescue ? "rescue_paywall" : "paywall",
    onRestoreSuccess: options.onRestoreSuccess,
    onRestoreFailed: options.onRestoreFailed,
  });
  const { isBusy: isPurchasing, run } = useOneAtATime();

  const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>("annual");

  const screen: PaymentsEventMap["paywall_close_button_pressed"] = { is_rescue_offer: isRescue };

  const handleSubscriptionTypeChange = (type: SubscriptionType) => {
    onTrackEvent("paywall_subscription_type_changed", { type });
    setSubscriptionType(type);
  };

  const handleRestorePurchases = () =>
    run(async () => {
      await restore();
    });

  const handlePurchasePackage = async () => {
    const purchase: PaymentsEventMap["paywall_purchase_package"] = isRescue
      ? { type: "rescue", is_rescue_offer: true }
      : { type: subscriptionType, is_rescue_offer: false };
    let offer: PurchasesPackage | undefined;
    let onSuccess: (() => void) | undefined;

    if (options.variant === "rescue") {
      offer = options.rescueOffer;
      onSuccess = options.onPurchaseSuccess;
    } else if (options.monthlyOffer && options.annualOffer) {
      offer = subscriptionType === "monthly" ? options.monthlyOffer : options.annualOffer;
      onSuccess = () => options.onPurchaseSuccess?.(subscriptionType);
    }

    if (!offer) {
      return;
    }

    const selectedOffer = offer;

    await run(async () => {
      onTrackEvent("paywall_purchase_package", purchase);

      const purchased = await purchasePackage(selectedOffer);

      if (purchased) {
        onTrackEvent("paywall_purchase_success", purchase);
        onSuccess?.();
      } else if (purchased === undefined) {
        onTrackEvent("paywall_purchase_cancelled", purchase);
      } else {
        onTrackEvent("paywall_purchase_failed", purchase);
        onPurchaseFailed?.();
      }
    });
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
    isPurchasing,
    handleTermsPress,
    handlePrivacyPress,
    handleClosePress,
    handleRestorePurchases,
    handlePurchasePackage,
  };

  return isRescue ? actions : { ...actions, subscriptionType, handleSubscriptionTypeChange };
}
