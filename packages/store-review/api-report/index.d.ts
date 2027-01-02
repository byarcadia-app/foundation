/** Where the app keeps the days it was opened, as `YYYY-MM-DD` keys; an empty list for none. */
type DaysOpenedStorage = {
  read: () => readonly string[];
  write: (days: readonly string[]) => void;
};
/** The days the app must have been opened before each ask, counted anew after every ask. */
type DaysOpenedConfig = {
  /** How many distinct days earn an ask; 2 keeps the first ask off the day of the install. */
  count: number;
  storage: DaysOpenedStorage;
};
/**
 * What failed: the SDK's `isAvailableAsync` or `requestReview`, the app's `storage.write`,
 * `onAsked` or `isEligible` before the prompt, or its storage of the days opened or the failure day.
 */
type StoreReviewOperation = "isAvailable" | "requestReview" | "write" | "asked" | "daysOpened" | "isEligible" | "failureDay";
/** Where the app keeps the day of the last failure, as a `YYYY-MM-DD` key; `null` for none. */
type FailureDayStorage = {
  read: () => string | null;
  write: (day: string) => void;
};
/** The last ask: its time in epoch milliseconds, and how many asks went out with it, from 1. */
type StoreReviewAsk = {
  at: number;
  count: number;
};
/** Where the app keeps the last ask; `null` for none. */
type StoreReviewStorage = {
  read: () => StoreReviewAsk | null;
  write: (ask: StoreReviewAsk) => void;
};
type StoreReviewConfig = {
  /** `isAvailableAsync` from expo-store-review: `false` on TestFlight and without the Play Store. */
  isAvailableAsync: () => Promise<boolean>;
  /** `requestReview` from expo-store-review. */
  requestReview: () => Promise<void>;
  /**
   * The app's own rule for whether the moment may ask at all, read at the call and again right
   * before the prompt. Without it, every moment the app calls at may ask.
   */
  isEligible?: () => boolean;
  storage: StoreReviewStorage;
  /**
   * The distinct days the app must have been opened before the first ask, and again after each one,
   * checked before `isEligible`. `watchDaysOpened` and each call that may ask record them.
   */
  daysOpened: DaysOpenedConfig;
  /**
   * Keeps the day `noteFailure` records, so a relaunch on that day still does not ask. Without it,
   * the day lives in memory.
   */
  failureDayStorage?: FailureDayStorage;
  /** Called once `requestReview` returns: the ask is spent. */
  onAsked?: () => void;
  /**
   * Called with each failure. Without it, a rejection from the SDK is dropped, and a throw from
   * the app's own code is rethrown on a later task: `storage.write`, `onAsked`,
   * `daysOpened.storage`, `failureDayStorage`, or `isEligible` before the prompt.
   */
  onError?: (cause: unknown, context: {
    operation: StoreReviewOperation;
  }) => void;
};
type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
  /** Records today, the device's local day, as one something failed on: no ask opens on it. */
  noteFailure: () => void;
  /**
   * Counts today among the days the app was opened, now and at every return to the foreground,
   * and returns the unsubscribe.
   */
  watchDaysOpened: () => () => void;
};
/**
 * Asks for a store rating while a person is still new to the app: the second ask 3 days after the
 * first, the third 7 days later, then every 30 days. The app keeps the last ask.
 */
export declare function createStoreReview(config: StoreReviewConfig): StoreReview;
export type { DaysOpenedConfig, DaysOpenedStorage, FailureDayStorage, StoreReview, StoreReviewAsk, StoreReviewConfig, StoreReviewOperation, StoreReviewStorage };