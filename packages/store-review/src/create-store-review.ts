import { AppState } from "react-native";

/** Where the app keeps the time of the last ask, in epoch milliseconds; `null` for none. */
export type StoreReviewStorage = {
  read: () => number | null;
  write: (at: number) => void;
};

export type StoreReviewConfig = {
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

export type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
};

/** Never inside the tap that calls it: StoreKit and Expo both say not to ask from a button. */
const ASK_DELAY_MS = 1000;

/** 3 × 122 = 366, so no 365-day window holds more than the three showings iOS allows. */
const DAYS_BETWEEN_ASKS = 122;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export function createStoreReview(config: StoreReviewConfig): StoreReview {
  const isDue = (now: number) => {
    if (!config.isEligible()) {
      return false;
    }

    const lastAskedAt = config.storage.read();
    return lastAskedAt === null || now - lastAskedAt >= DAYS_BETWEEN_ASKS * DAY_MS;
  };

  const ask = async (calledAt: number) => {
    if (AppState.currentState !== "active") {
      return;
    }

    try {
      if (!(await config.isAvailableAsync())) {
        return;
      }
      await config.requestReview();
      config.storage.write(calledAt);
    } catch {
      // iOS throws without a foreground scene, Android when Play's review flow fails. `ask` runs
      // inside a timer, so a throw from the app's own setter would reject unhandled.
      return;
    }

    // The ask is spent. This Package takes no `onError`, so a throw from the app's `onAsked` goes to
    // the global handler on a later task (ADR 0007).
    try {
      config.onAsked?.();
    } catch (thrown) {
      setTimeout(() => {
        throw thrown;
      }, 0);
    }
  };

  // The time is written only once the prompt returns, so a second call within the delay finds the
  // ask still due.
  let isAskPending = false;

  const askForStoreReviewIfDue: StoreReview["askForStoreReviewIfDue"] = () => {
    const calledAt = Date.now();
    if (isAskPending || !isDue(calledAt)) {
      return;
    }

    isAskPending = true;
    setTimeout(() => {
      void ask(calledAt).finally(() => {
        isAskPending = false;
      });
    }, ASK_DELAY_MS);
  };

  return { askForStoreReviewIfDue };
}
