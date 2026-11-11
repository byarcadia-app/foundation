/** Where the app keeps the time of the last ask, in epoch milliseconds; `null` for none. */
type StoreReviewStorage = {
  read: () => number | null;
  write: (at: number) => void;
};
/** What failed: the SDK's `isAvailableAsync` or `requestReview`, the app's `storage.write` or `onAsked`. */
type StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked";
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
  /**
   * Called with each failure. Without it, a rejection from the SDK is dropped, and a throw from
   * `storage.write` or `onAsked` is rethrown on a later task.
   */
  onError?: (cause: unknown, context: {
    operation: StoreReviewOperation;
  }) => void;
};
type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
};
/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export declare function createStoreReview(config: StoreReviewConfig): StoreReview;
export type { StoreReview, StoreReviewConfig, StoreReviewOperation, StoreReviewStorage };