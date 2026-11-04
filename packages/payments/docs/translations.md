# Translations

The Package renders no UI and shows no message itself. It holds the strings the app shows when a
purchase or a restore fails, with English defaults, so every paywall reads them from one place.

```ts
import type { PaymentsTranslations } from "@byarcadia-app/payments";

type PaymentsTranslations = {
  purchaseError: { title: string; message: string };
  restoreError: { title: string; message: string };
};
```

| key                     | default                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| `purchaseError.title`   | `Purchase Error`                                                  |
| `purchaseError.message` | `There was a problem processing your purchase. Please try again.` |
| `restoreError.title`    | `Restore Error`                                                   |
| `restoreError.message`  | `There was a problem restoring your purchases. Please try again.` |

## Replace them

The provider's `translations` takes a `Partial<PaymentsTranslations>`. A group left out keeps its
English strings, and a group passed carries both its `title` and its `message`.

Build the strings from the app's i18n in a component that renders again when the language changes,
and memoize them on what changes with it, such as the app's `t`. A new object on each render gives
every hook below the provider a new value.

```tsx
const translations = useMemo(
  () => ({
    purchaseError: {
      title: t("paywall.purchaseError.title"),
      message: t("paywall.purchaseError.message"),
    },
    restoreError: {
      title: t("paywall.restoreError.title"),
      message: t("paywall.restoreError.message"),
    },
  }),
  [t],
);

<PaymentsProvider entitlementName="Pro" translations={translations}>
  <Stack />
</PaymentsProvider>;
```

## Read them

`usePayments().translations` holds the merged strings. A paywall shows them from its failure
callbacks:

```tsx
const { translations } = usePayments();

const paywall = usePaywall({
  monthlyOffer,
  annualOffer,
  onPurchaseFailed: () =>
    Alert.alert(translations.purchaseError.title, translations.purchaseError.message),
  onRestoreFailed: () =>
    Alert.alert(translations.restoreError.title, translations.restoreError.message),
});
```

`onPurchaseFailed` runs when a purchase fails or leaves the entitlement inactive, and
`onRestoreFailed` when a restore finds nothing or fails. A cancelled purchase calls neither.
