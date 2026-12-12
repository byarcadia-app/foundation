import { AppState } from "react-native";

import { hasReachedCount, withDayOpened } from "./days-opened.ts";
import type { DaysOpenedConfig } from "./days-opened.ts";

/** Where the app keeps the time of the last ask, in epoch milliseconds; `null` for none. */
export type StoreReviewStorage = {
  read: () => number | null;
  write: (at: number) => void;
};

/**
 * What failed: the SDK's `isAvailableAsync` or `requestReview`, the app's `storage.write` or
 * `onAsked`, or the app's `daysOpened.storage` while it records a day.
 */
export type StoreReviewOperation =
  | "isAvailable"
  | "requestReview"
  | "write"
  | "asked"
  | "daysOpened";

export type StoreReviewConfig = {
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
  onError?: (cause: unknown, context: { operation: StoreReviewOperation }) => void;
};

export type StoreReview = {
  /** Decides at the call whether an ask is due, and asks a second later while the app is active. */
  askForStoreReviewIfDue: () => void;
  /**
   * Counts today among the days the app was opened, now and at every return to the foreground,
   * and returns the unsubscribe. It records nothing without `daysOpened`.
   */
  watchDaysOpened: () => () => void;
};

/** Never inside the tap that calls it: StoreKit and Expo both say not to ask from a button. */
const ASK_DELAY_MS = 1000;

/** 3 × 122 = 366, so no 365-day window holds more than the three showings iOS allows. */
const DAYS_BETWEEN_ASKS = 122;
const DAY_MS = 24 * 60 * 60 * 1000;

const SDK_OPERATIONS: ReadonlySet<StoreReviewOperation> = new Set(["isAvailable", "requestReview"]);

const NO_OP = () => {};

/** A throw nobody can report goes to the global handler on a later task (ADR 0007). */
function rethrowLater(cause: unknown): void {
  setTimeout(() => {
    throw cause;
  }, 0);
}

/** Asks for a store rating at most once in 122 days, keeping the time of the last ask in the app. */
export function createStoreReview(config: StoreReviewConfig): StoreReview {
  // The time of the last ask this factory made: once the prompt returned the ask is spent, even when
  // the app's storage cannot keep it.
  let askedAt: number | null = null;

  const isDue = (now: number) => {
    const { daysOpened } = config;
    if (daysOpened && !hasReachedCount(daysOpened.storage.read(), daysOpened.count)) {
      return false;
    }

    if (config.isEligible && !config.isEligible()) {
      return false;
    }

    const lastAskedAt = Math.max(config.storage.read() ?? -Infinity, askedAt ?? -Infinity);
    return now - lastAskedAt >= DAYS_BETWEEN_ASKS * DAY_MS;
  };

  // The SDK's failure is the platform's answer, not the app's bug: without `onError` it is dropped.
  // A throw from the app's own `storage.write` or `onAsked` is rethrown instead.
  const report = (cause: unknown, operation: StoreReviewOperation) => {
    if (!config.onError) {
      if (!SDK_OPERATIONS.has(operation)) {
        rethrowLater(cause);
      }
      return;
    }

    try {
      config.onError(cause, { operation });
    } catch (thrown) {
      rethrowLater(thrown);
    }
  };

  // `ask` runs inside a timer, so nothing in it may reject.
  const ask = async (calledAt: number) => {
    if (AppState.currentState !== "active") {
      return;
    }

    try {
      if (!(await config.isAvailableAsync())) {
        return;
      }
    } catch (cause) {
      report(cause, "isAvailable");
      return;
    }

    // iOS throws without a foreground scene, Android when Play's review flow fails: nothing showed.
    try {
      await config.requestReview();
    } catch (cause) {
      report(cause, "requestReview");
      return;
    }

    // The ask is spent: the prompt returned, whatever the app's storage and `onAsked` do next.
    askedAt = calledAt;
    try {
      config.storage.write(calledAt);
    } catch (cause) {
      report(cause, "write");
    }

    try {
      config.onAsked?.();
    } catch (cause) {
      report(cause, "asked");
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

  const recordDayOpened = (daysOpened: DaysOpenedConfig) => {
    try {
      const days = daysOpened.storage.read();
      const next = withDayOpened(days, new Date(), daysOpened.count);
      if (next !== days) {
        daysOpened.storage.write(next);
      }
    } catch (cause) {
      report(cause, "daysOpened");
    }
  };

  const watchDaysOpened: StoreReview["watchDaysOpened"] = () => {
    const { daysOpened } = config;
    if (!daysOpened) {
      return NO_OP;
    }

    recordDayOpened(daysOpened);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        recordDayOpened(daysOpened);
      }
    });

    return () => {
      subscription.remove();
    };
  };

  return { askForStoreReviewIfDue, watchDaysOpened };
}
