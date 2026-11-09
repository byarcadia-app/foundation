/** Where the app keeps the time of the last ask, in epoch milliseconds; `null` for none. */
type StoreReviewStorage = {
  read: () => number | null;
  write: (at: number) => void;
};
type StoreReviewConfig = {
  /** `isAvailableAsync` from expo-store-review: `false` on TestFlight and without the Play Store. */
  isAvailableAsync: () => Promise<boolean>;
  /** `requestReview` from expo-store-review. */
  requestReview: () => Promise<void>;
  /** The app's own rule for whether the moment may ask at all, read at the call. */
  isEligible: () => boolean;
  storage: StoreReviewStorage;
  /** Called once `requestReview` returns: the ask is spent. */
  onAsked?: () => void;
};
type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
};
/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export declare function createStoreReview(config: StoreReviewConfig): StoreReview;
export type { StoreReview, StoreReviewConfig, StoreReviewStorage };