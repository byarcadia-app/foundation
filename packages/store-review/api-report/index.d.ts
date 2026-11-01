//#region src/create-store-review.d.ts
type StoreReviewConfig = {
  /** `isAvailableAsync` from expo-store-review: `false` on TestFlight and without the Play Store. */
  isAvailableAsync: () => Promise<boolean>;
  /** `requestReview` from expo-store-review. */
  requestReview: () => Promise<void>;
  /** The app's own rule for whether the moment may ask at all, read at the call. */
  isEligible: () => boolean;
  /** Reads the time of the last ask from the app's storage, in epoch milliseconds; `null` for none. */
  getLastAskedAt: () => number | null;
  /** Writes the time of an ask to the app's storage, in epoch milliseconds. */
  setLastAskedAt: (at: number) => void;
  /** Called once `requestReview` returns: the ask is spent. */
  onAsked?: () => void;
};
type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
};
/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export declare function createStoreReview(config: StoreReviewConfig): StoreReview;
//#endregion
export type { StoreReview, StoreReviewConfig };