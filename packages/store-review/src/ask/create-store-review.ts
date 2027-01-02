import { AppState } from "react-native";

import {
  calendarDaysBetween,
  hasReachedCount,
  withDayOpened,
} from "#src/days-opened/days-opened.ts";
import type { DaysOpenedConfig } from "#src/days-opened/days-opened.ts";
import { createReport } from "#src/errors/report-error.ts";
import type { StoreReviewOperation } from "#src/errors/report-error.ts";
import { createFailureDay } from "#src/failure-day/failure-day.ts";
import type { FailureDayStorage } from "#src/failure-day/failure-day.ts";

/** The last ask: its time in epoch milliseconds, and how many asks went out with it, from 1. */
export type StoreReviewAsk = {
  at: number;
  count: number;
};

/** Where the app keeps the last ask; `null` for none. */
export type StoreReviewStorage = {
  read: () => StoreReviewAsk | null;
  write: (ask: StoreReviewAsk) => void;
};

export type StoreReviewConfig = {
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
  onError?: (cause: unknown, context: { operation: StoreReviewOperation }) => void;
};

export type StoreReview = {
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

/** Never inside the tap that calls it: StoreKit and Expo both say not to ask from a button. */
const ASK_DELAY_MS = 1000;

/** The calendar days from the first ask to the second, and from the second to the third (ADR 0023). */
const DAYS_TO_NEXT_ASK = [3, 7];
/** From the third ask on: iOS caps the showings itself and never says whether one was shown. */
const DAYS_BETWEEN_LATER_ASKS = 30;

function isGapOver(lastAsk: StoreReviewAsk, now: Date): boolean {
  const gap = DAYS_TO_NEXT_ASK[lastAsk.count - 1] ?? DAYS_BETWEEN_LATER_ASKS;
  return calendarDaysBetween(new Date(lastAsk.at), now) >= gap;
}

/**
 * Asks for a store rating while a person is still new to the app: the second ask 3 days after the
 * first, the third 7 days later, then every 30 days. The app keeps the last ask.
 */
export function createStoreReview(config: StoreReviewConfig): StoreReview {
  // The last ask this factory made: once the prompt returned the ask is spent, even when the app's
  // storage cannot keep it.
  let ownAsk: StoreReviewAsk | null = null;
  const report = createReport(config);
  const failureDay = createFailureDay(config.failureDayStorage, report);

  const readLastAsk = (): StoreReviewAsk | null => {
    const stored = config.storage.read();
    return ownAsk && (!stored || ownAsk.at > stored.at) ? ownAsk : stored;
  };

  /** Counts the day of `now` and returns the days; a throwing read reaches the caller. */
  const recordDayOpened = (now: Date, lastAsk: StoreReviewAsk | null): readonly string[] => {
    const { count, storage } = config.daysOpened;
    const days = storage.read();
    const next = withDayOpened(days, now, { count, lastAskedAt: lastAsk?.at ?? null });

    if (next !== days) {
      try {
        storage.write(next);
      } catch (cause) {
        report(cause, "daysOpened");
      }
    }

    return next;
  };

  const isDue = (now: Date, lastAsk: StoreReviewAsk | null) => {
    // Recorded here too, so an app that never calls `watchDaysOpened` still reaches the count.
    const days = recordDayOpened(now, lastAsk);
    if (!hasReachedCount(days, config.daysOpened.count, lastAsk?.at ?? null)) {
      return false;
    }

    if (failureDay.isNotedOn(now)) {
      return false;
    }

    if (config.isEligible && !config.isEligible()) {
      return false;
    }

    return !lastAsk || isGapOver(lastAsk, now);
  };

  /** The second look, right before the prompt: a failure or a "no" may have come since the call. */
  const isStillAllowed = (calledAt: Date): boolean => {
    // The day of the call too: midnight may fall between a failure and the prompt.
    if (failureDay.isNotedOn(calledAt, new Date())) {
      return false;
    }

    try {
      return config.isEligible?.() ?? true;
    } catch (cause) {
      report(cause, "isEligible");
      return false;
    }
  };

  // `ask` runs inside a timer, so nothing in it may reject.
  const ask = async (next: StoreReviewAsk) => {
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

    // After the last await, so nothing runs between this check and the prompt.
    if (!isStillAllowed(new Date(next.at))) {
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
    ownAsk = next;
    try {
      config.storage.write(next);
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
    if (isAskPending) {
      return;
    }

    const now = new Date();
    const lastAsk = readLastAsk();
    if (!isDue(now, lastAsk)) {
      return;
    }

    const next: StoreReviewAsk = { at: now.getTime(), count: (lastAsk?.count ?? 0) + 1 };

    isAskPending = true;
    setTimeout(() => {
      void ask(next).finally(() => {
        isAskPending = false;
      });
    }, ASK_DELAY_MS);
  };

  const recordToday = () => {
    try {
      recordDayOpened(new Date(), readLastAsk());
    } catch (cause) {
      report(cause, "daysOpened");
    }
  };

  const watchDaysOpened: StoreReview["watchDaysOpened"] = () => {
    recordToday();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        recordToday();
      }
    });

    return () => {
      subscription.remove();
    };
  };

  return { askForStoreReviewIfDue, noteFailure: failureDay.note, watchDaysOpened };
}
