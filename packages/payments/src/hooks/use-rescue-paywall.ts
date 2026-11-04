import { Linking } from "react-native";
import type { PurchasesPackage } from "react-native-purchases";

import { useOneAtATime } from "#src/hooks/use-one-at-a-time.ts";
import { useRestore } from "#src/hooks/use-restore.ts";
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
  const { purchasePackage, onTrackEvent } = usePayments();
  const { restore } = useRestore<"rescue_paywall">({
    source: "rescue_paywall",
    onRestoreSuccess,
    onRestoreFailed,
  });
  const { isBusy: isPurchasing, run } = useOneAtATime();

  const handleRestorePurchases = () =>
    run(async () => {
      await restore();
    });

  const handlePurchasePackage = async () => {
    if (!rescueOffer) return;

    await run(async () => {
      onTrackEvent?.("paywall_purchase_package", { type: "rescue", is_rescue_offer: true });

      const purchased = await purchasePackage(rescueOffer);

      if (purchased) {
        onTrackEvent?.("paywall_purchase_success", { type: "rescue", is_rescue_offer: true });
        onPurchaseSuccess?.();
      } else if (purchased === undefined) {
        onTrackEvent?.("paywall_purchase_cancelled", { type: "rescue", is_rescue_offer: true });
      } else {
        onTrackEvent?.("paywall_purchase_failed", { type: "rescue", is_rescue_offer: true });
        onPurchaseFailed?.();
      }
    });
  };

  const handleClosePress = () => {
    onTrackEvent?.("paywall_close_button_pressed", {
      is_rescue_offer: true,
    });
    onClose?.();
  };

  const handleTermsPress = () => {
    onTrackEvent?.("paywall_terms_pressed", { is_rescue_offer: true });
    if (termsUrl) {
      void Linking.openURL(termsUrl);
    }
  };

  const handlePrivacyPress = () => {
    onTrackEvent?.("paywall_privacy_pressed", { is_rescue_offer: true });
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
