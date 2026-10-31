import { vi } from "vite-plus/test";

import { createStoreReview } from "#src/index.ts";
import type { StoreReview } from "#src/index.ts";

type Setup = {
  /** The time of the last ask the app's storage holds, in epoch milliseconds. */
  lastAskedAt?: number | null;
  isEligible?: () => boolean;
  /** What `isAvailableAsync` from expo-store-review resolves to: `false` on TestFlight. */
  isAvailable?: boolean;
  /** `requestReview` from expo-store-review; it resolves by default. */
  requestReview?: () => Promise<void>;
};

/** An app's `createStoreReview` over in-memory storage and fakes of expo-store-review. */
export function appStoreReview(setup: Setup = {}) {
  let lastAskedAt = setup.lastAskedAt ?? null;
  const requestReview = vi.fn(setup.requestReview ?? (async () => undefined));
  const onAsked = vi.fn();

  const storeReview: StoreReview = createStoreReview({
    isAvailableAsync: async () => setup.isAvailable ?? true,
    requestReview,
    isEligible: setup.isEligible ?? (() => true),
    getLastAskedAt: () => lastAskedAt,
    setLastAskedAt: (at) => {
      lastAskedAt = at;
    },
    onAsked,
  });

  return {
    ...storeReview,
    /** The prompt expo-store-review was asked to show. */
    requestReview,
    onAsked,
    storedLastAskedAt: () => lastAskedAt,
  };
}
