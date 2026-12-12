/** Where the app keeps the days it was opened, as `YYYY-MM-DD` keys; an empty list for none. */
type DaysOpenedStorage = {
  read: () => readonly string[];
  write: (days: readonly string[]) => void;
};
/** The days the app must have been opened before the first ask. */
type DaysOpenedConfig = {
  /** How many distinct days earn the first ask. The stored list stops growing at it. */
  count: number;
  storage: DaysOpenedStorage;
};
/** Where the app keeps the time of the last ask, in epoch milliseconds; `null` for none. */
type StoreReviewStorage = {
  read: () => number | null;
  write: (at: number) => void;
};
/**
 * What failed: the SDK's `isAvailableAsync` or `requestReview`, the app's `storage.write` or
 * `onAsked`, or the app's `daysOpened.storage` while it records a day.
 */
type StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened";
type StoreReviewConfig = {
  /** `isAvailableAsync` from expo-store-review: `false` on TestFlight and without the Play Store. */
  isAvailableAsync: () => Promise<boolean>;
  /** `requestReview` from expo-store-review. */
  requestReview: () => Promise<void>;
  /**
   * The app's own rule for whether the moment may ask at all, read at the call. Without it, every
   * moment the app calls at may ask.
   */
  isEligible?: () => boolean;
  storage: StoreReviewStorage;
  /**
   * The distinct days the app must have been opened before the first ask, checked before
   * `isEligible`. `watchDaysOpened` records them.
   */
  daysOpened?: DaysOpenedConfig;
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
  /**
   * Counts today among the days the app was opened, now and at every return to the foreground,
   * and returns the unsubscribe. It records nothing without `daysOpened`.
   */
  watchDaysOpened: () => () => void;
};
/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export declare function createStoreReview(config: StoreReviewConfig): StoreReview;
export type { DaysOpenedConfig, DaysOpenedStorage, StoreReview, StoreReviewConfig, StoreReviewOperation, StoreReviewStorage };