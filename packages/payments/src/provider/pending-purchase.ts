import type { CustomerInfo, PurchasesSubscriptionInfo } from "react-native-purchases";

/** A purchase the store holds for approval, such as Ask to Buy. */
export type PendingPurchase = {
  /** The store's id of the product the person asked for. */
  productIdentifier: string;
  /** When the person asked, in epoch milliseconds. */
  askedAt: number;
};

/** Where the app keeps the purchase that waits for approval; `null` for none. */
export type PendingPurchaseStorage = {
  read: () => PendingPurchase | null;
  write: (purchase: PendingPurchase | null) => void;
};

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** How long after the ask a purchase date still answers it. */
const APPROVAL_WINDOW_MS = 7 * DAY_MS;
/** How far before the ask that date may lie: the phone's clock may run ahead of the store's. */
const CLOCK_DRIFT_MS = HOUR_MS;
/** How long a store retries a failed payment, and may still renew the subscription. */
const BILLING_RETRY_MS = 60 * DAY_MS;

const findSubscription = (
  info: CustomerInfo,
  productIdentifier: string,
): PurchasesSubscriptionInfo | undefined =>
  Object.values(info.subscriptionsByProductIdentifier).find(
    (subscription) =>
      subscription.productIdentifier === productIdentifier ||
      // On Google Play a package's product id ends with its base plan, as in `pro:annual`.
      `${subscription.productIdentifier}:${subscription.productPlanIdentifier}` ===
        productIdentifier,
  );

/**
 * The date the person first took `subscription`, which a renewal leaves as it is. None when another
 * plan has the same one: a change of plan carries it over, so it says nothing of this product.
 */
const firstPurchaseDate = (
  info: CustomerInfo,
  subscription: PurchasesSubscriptionInfo | undefined,
): string | null => {
  const date = subscription?.originalPurchaseDate ?? null;
  const isCarriedOver = Object.values(info.subscriptionsByProductIdentifier).some(
    (other) => other !== subscription && other.originalPurchaseDate === date,
  );

  return isCarriedOver ? null : date;
};

/**
 * Whether `info` names the product as bought on a date that belongs to the ask, be it the date of
 * the ask or of the approval.
 */
export const isApproved = (
  info: CustomerInfo,
  { productIdentifier, askedAt }: PendingPurchase,
): boolean => {
  const subscription = findSubscription(info, productIdentifier);
  const dates = [
    info.allPurchaseDates[productIdentifier],
    subscription?.purchaseDate,
    // Still the date of the approval when the app opens after a renewal.
    firstPurchaseDate(info, subscription),
  ];

  return dates.some((date) => {
    const sinceAsk = Date.parse(date ?? "") - askedAt;

    return sinceAsk >= -CLOCK_DRIFT_MS && sinceAsk <= APPROVAL_WINDOW_MS;
  });
};

/**
 * Whether the subscription the person asked for runs without an approval, or had a failed payment at
 * the ask that the store still retries. Its next renewal would pass for the approval.
 */
export const renewsWithoutApproval = (info: CustomerInfo, purchase: PendingPurchase): boolean => {
  const subscription = findSubscription(info, purchase.productIdentifier);
  const failedBeforeAsk =
    purchase.askedAt - Date.parse(subscription?.billingIssuesDetectedAt ?? "");
  const isRetried = failedBeforeAsk >= 0 && failedBeforeAsk <= BILLING_RETRY_MS;

  return (subscription?.isActive === true || isRetried) && !isApproved(info, purchase);
};

/** Whether the person holds the product: an active subscription, or a one-time purchase. */
export const holdsProduct = (info: CustomerInfo, productIdentifier: string): boolean =>
  findSubscription(info, productIdentifier)?.isActive === true ||
  info.nonSubscriptionTransactions.some(
    (transaction) => transaction.productIdentifier === productIdentifier,
  );
