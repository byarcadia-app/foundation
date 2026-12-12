import { vi } from "vite-plus/test";

import { createStoreReview } from "#src/index.ts";
import type { StoreReview, StoreReviewOperation } from "#src/index.ts";

type Setup = {
  /** The time of the last ask the app's storage holds, in epoch milliseconds. */
  lastAskedAt?: number | null;
  /** The app's `isEligible`; the app passes none by default. */
  isEligible?: () => boolean;
  /** What `isAvailableAsync` from expo-store-review resolves to: `false` on TestFlight. */
  isAvailable?: boolean;
  /** `requestReview` from expo-store-review; it resolves by default. */
  requestReview?: () => Promise<void>;
  /** The app's write to its storage; it stores in memory by default. */
  write?: (at: number) => void;
  /** The app's `onAsked`; it does nothing by default. */
  onAsked?: () => void;
  /** What `isAvailableAsync` from expo-store-review does; it resolves `isAvailable` by default. */
  isAvailableAsync?: () => Promise<boolean>;
  /** The count of days opened that earns the first ask; the app passes none by default. */
  daysOpenedCount?: number;
  /** The days the app's storage holds as opened, as `YYYY-MM-DD` keys. */
  daysOpened?: readonly string[];
  /** Replaces the app's days-opened `read` or `write`, which store in memory by default. */
  daysOpenedStorage?: {
    read?: () => readonly string[];
    write?: (days: readonly string[]) => void;
  };
  /** The app's `onError`; the app passes none by default. */
  onError?: (cause: unknown, context: { operation: StoreReviewOperation }) => void;
};

/** An app's `createStoreReview` over in-memory storage and fakes of expo-store-review. */
export function appStoreReview(setup: Setup = {}) {
  let lastAskedAt = setup.lastAskedAt ?? null;
  let daysOpened: readonly string[] = setup.daysOpened ?? [];
  const requestReview = vi.fn(setup.requestReview ?? (async () => undefined));
  const onAsked = vi.fn(setup.onAsked ?? (() => {}));

  const storeReview: StoreReview = createStoreReview({
    isAvailableAsync: setup.isAvailableAsync ?? (async () => setup.isAvailable ?? true),
    requestReview,
    ...(setup.isEligible ? { isEligible: setup.isEligible } : {}),
    storage: {
      read: () => lastAskedAt,
      write:
        setup.write ??
        ((at) => {
          lastAskedAt = at;
        }),
    },
    onAsked,
    ...(setup.daysOpenedCount === undefined
      ? {}
      : {
          daysOpened: {
            count: setup.daysOpenedCount,
            storage: {
              read: setup.daysOpenedStorage?.read ?? (() => daysOpened),
              write:
                setup.daysOpenedStorage?.write ??
                ((days: readonly string[]) => {
                  daysOpened = days;
                }),
            },
          },
        }),
    ...(setup.onError ? { onError: setup.onError } : {}),
  });

  return {
    ...storeReview,
    /** The prompt expo-store-review was asked to show. */
    requestReview,
    onAsked,
    storedLastAskedAt: () => lastAskedAt,
    storedDaysOpened: () => daysOpened,
  };
}
