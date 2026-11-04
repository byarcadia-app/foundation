import { useState } from "react";
import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { useOneAtATime } from "#src/hooks/use-one-at-a-time.ts";
import { useRestore } from "#src/hooks/use-restore.ts";
import { usePayments } from "#src/provider/use-payments.ts";

interface UsePaywallOptions {
  monthlyOffer?: PurchasesPackage;
  annualOffer?: PurchasesPackage;
  onClose?: () => void;
  onPurchaseSuccess?: (subscriptionType: "monthly" | "annual") => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
}

interface UsePaywallResult {
  subscriptionType: "monthly" | "annual";
  isPurchasing: boolean;
  handleSubscriptionTypeChange: (type: "monthly" | "annual") => void;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<void>;
  handlePurchasePackage: () => Promise<void>;
}

/**
 * Drives the main paywall: the chosen plan, purchase, restore, close and legal links. A cancelled
 * purchase is tracked as `paywall_purchase_cancelled` and calls no failure callback.
 */
export const usePaywall = ({
  monthlyOffer,
  annualOffer,
  onClose,
  onPurchaseSuccess,
  onPurchaseFailed,
  onRestoreSuccess,
  onRestoreFailed,
  termsUrl,
  privacyUrl,
}: UsePaywallOptions): UsePaywallResult => {
  const { purchasePackage, onTrackEvent } = usePayments();
  const { restore } = useRestore<"paywall">({
    source: "paywall",
    onRestoreSuccess,
    onRestoreFailed,
  });
  const { isBusy: isPurchasing, run } = useOneAtATime();

  const [subscriptionType, setSubscriptionType] = useState<"monthly" | "annual">("annual");

  const handleSubscriptionTypeChange = (type: "monthly" | "annual") => {
    onTrackEvent?.("paywall_subscription_type_changed", { type });
    setSubscriptionType(type);
  };

  const handleRestorePurchases = () =>
    run(async () => {
      await restore();
    });

  const handlePurchasePackage = async () => {
    if (!monthlyOffer || !annualOffer) return;

    await run(async () => {
      onTrackEvent?.("paywall_purchase_package", {
        type: subscriptionType,
        is_rescue_offer: false,
      });

      const selectedOffer = subscriptionType === "monthly" ? monthlyOffer : annualOffer;
      const purchased = await purchasePackage(selectedOffer);

      if (purchased) {
        onTrackEvent?.("paywall_purchase_success", {
          type: subscriptionType,
          is_rescue_offer: false,
        });
        onPurchaseSuccess?.(subscriptionType);
      } else if (purchased === undefined) {
        onTrackEvent?.("paywall_purchase_cancelled", {
          type: subscriptionType,
          is_rescue_offer: false,
        });
      } else {
        onTrackEvent?.("paywall_purchase_failed", {
          type: subscriptionType,
          is_rescue_offer: false,
        });
        onPurchaseFailed?.();
      }
    });
  };

  const handleClosePress = () => {
    onTrackEvent?.("paywall_close_button_pressed", {
      is_rescue_offer: false,
    });
    onClose?.();
  };

  const handleTermsPress = () => {
    onTrackEvent?.("paywall_terms_pressed", { is_rescue_offer: false });
    if (termsUrl) {
      void Linking.openURL(termsUrl);
    }
  };

  const handlePrivacyPress = () => {
    onTrackEvent?.("paywall_privacy_pressed", { is_rescue_offer: false });
    if (privacyUrl) {
      void Linking.openURL(privacyUrl);
    }
  };

  return {
    subscriptionType,
    isPurchasing,
    handleSubscriptionTypeChange,
    handleTermsPress,
    handlePrivacyPress,
    handleClosePress,
    handleRestorePurchases,
    handlePurchasePackage,
  };
};
