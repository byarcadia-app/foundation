import { vi } from "vite-plus/test";

import { createStoreReview } from "#src/index.ts";
import type {
  FailureDayStorage,
  StoreReview,
  StoreReviewAsk,
  StoreReviewOperation,
} from "#src/index.ts";

type Setup = {
  /** The last ask the app's storage holds. */
  lastAsk?: StoreReviewAsk | null;
  /** The app's `isEligible`; the app passes none by default. */
  isEligible?: () => boolean;
  /** What `isAvailableAsync` from expo-store-review resolves to: `false` on TestFlight. */
  isAvailable?: boolean;
  /** `requestReview` from expo-store-review; it resolves by default. */
  requestReview?: () => Promise<void>;
  /** The app's write to its storage; it stores in memory by default. */
  write?: (ask: StoreReviewAsk) => void;
  /** The app's `onAsked`; it does nothing by default. */
  onAsked?: () => void;
  /** What `isAvailableAsync` from expo-store-review does; it resolves `isAvailable` by default. */
  isAvailableAsync?: () => Promise<boolean>;
  /** The count of days opened that earns an ask; 1 by default, so the day of the call is enough. */
  daysOpenedCount?: number;
  /** The days the app's storage holds as opened, as `YYYY-MM-DD` keys. */
  daysOpened?: readonly string[];
  /** Replaces the app's days-opened `read` or `write`, which store in memory by default. */
  daysOpenedStorage?: {
    read?: () => readonly string[];
    write?: (days: readonly string[]) => void;
  };
  /** The app's `failureDayStorage`; the app passes none by default. */
  failureDayStorage?: FailureDayStorage;
  /** The app's `onError`; the app passes none by default. */
  onError?: (cause: unknown, context: { operation: StoreReviewOperation }) => void;
};

/** An app's `createStoreReview` over in-memory storage and fakes of expo-store-review. */
export function appStoreReview(setup: Setup = {}) {
  let lastAsk = setup.lastAsk ?? null;
  let daysOpened: readonly string[] = setup.daysOpened ?? [];
  const requestReview = vi.fn(setup.requestReview ?? (async () => undefined));
  const onAsked = vi.fn(setup.onAsked ?? (() => {}));

  const storeReview: StoreReview = createStoreReview({
    isAvailableAsync: setup.isAvailableAsync ?? (async () => setup.isAvailable ?? true),
    requestReview,
    ...(setup.isEligible ? { isEligible: setup.isEligible } : {}),
    storage: {
      read: () => lastAsk,
      write:
        setup.write ??
        ((ask) => {
          lastAsk = ask;
        }),
    },
    onAsked,
    daysOpened: {
      count: setup.daysOpenedCount ?? 1,
      storage: {
        read: setup.daysOpenedStorage?.read ?? (() => daysOpened),
        write:
          setup.daysOpenedStorage?.write ??
          ((days) => {
            daysOpened = days;
          }),
      },
    },
    ...(setup.failureDayStorage ? { failureDayStorage: setup.failureDayStorage } : {}),
    ...(setup.onError ? { onError: setup.onError } : {}),
  });

  return {
    ...storeReview,
    /** The prompt expo-store-review was asked to show. */
    requestReview,
    onAsked,
    storedLastAsk: () => lastAsk,
    storedDaysOpened: () => daysOpened,
  };
}
