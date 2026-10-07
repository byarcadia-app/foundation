import { useState } from "react";
import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { usePayments } from "#src/provider/use-payments.ts";

interface UseRescuePaywallOptions {
  rescueOffer?: PurchasesPackage;
  onClose?: () => void;
  onPurchaseSuccess?: () => void;
  onPurchaseFailed?: () => void;
  onRestoreSuccess?: () => void;
  onRestoreFailed?: () => void;
  termsUrl?: string;
  privacyUrl?: string;
}

interface UseRescuePaywallResult {
  isPurchasing: boolean;
  handleTermsPress: () => void;
  handlePrivacyPress: () => void;
  handleClosePress: () => void;
  handleRestorePurchases: () => Promise<void>;
  handlePurchasePackage: () => Promise<void>;
}

/**
 * Drives the rescue paywall for a single discounted package. A cancelled purchase is tracked as
 * `paywall_purchase_cancelled` and calls no failure callback.
 *
 * @example
 * const { rescueOffer } = useOfferings();
 * const { handlePurchasePackage, handleClosePress } = useRescuePaywall({
 *   rescueOffer,
 *   onPurchaseSuccess: () => router.back(),
 * });
 */
export const useRescuePaywall = ({
  rescueOffer,
  onClose,
  onPurchaseSuccess,
  onPurchaseFailed,
  onRestoreSuccess,
  onRestoreFailed,
  termsUrl,
  privacyUrl,
}: UseRescuePaywallOptions): UseRescuePaywallResult => {
  const { restorePurchases, purchasePackage, onTrackEvent } = usePayments();

  const [isPurchasing, setIsPurchasing] = useState(false);

  const handleRestorePurchases = async () => {
    onTrackEvent?.("paywall_restore_purchases");
    setIsPurchasing(true);

    try {
      const restored = await restorePurchases();

      if (restored) {
        onTrackEvent?.("paywall_restore_purchases_success");
        onRestoreSuccess?.();
      } else {
        onTrackEvent?.("paywall_restore_failed");
        onRestoreFailed?.();
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handlePurchasePackage = async () => {
    if (!rescueOffer) return;

    try {
      setIsPurchasing(true);
      onTrackEvent?.("paywall_purchase_package", {
        is_rescue_offer: true,
      });

      const purchased = await purchasePackage(rescueOffer);

      if (purchased) {
        onTrackEvent?.("paywall_purchase_success", {
          is_rescue_offer: true,
        });
        onPurchaseSuccess?.();
      } else if (purchased === undefined) {
        onTrackEvent?.("paywall_purchase_cancelled", {
          is_rescue_offer: true,
        });
      } else {
        onTrackEvent?.("paywall_purchase_failed");
        onPurchaseFailed?.();
      }
    } finally {
      setIsPurchasing(false);
    }
  };

  const handleClosePress = () => {
    onTrackEvent?.("paywall_close_button_pressed", {
      is_rescue_offer: true,
    });
    onClose?.();
  };

  const handleTermsPress = () => {
    onTrackEvent?.("paywall_terms_pressed");
    if (termsUrl) {
      void Linking.openURL(termsUrl);
    }
  };

  const handlePrivacyPress = () => {
    onTrackEvent?.("paywall_privacy_pressed");
    if (privacyUrl) {
      void Linking.openURL(privacyUrl);
    }
  };

  return {
    isPurchasing,
    handleTermsPress,
    handlePrivacyPress,
    handleClosePress,
    handleRestorePurchases,
    handlePurchasePackage,
  };
};
