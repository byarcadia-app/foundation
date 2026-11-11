import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { appStoreReview } from "#test/app-store-review.ts";
import { setAppState } from "#test/react-native.ts";

const NOW = new Date("2026-10-31T18:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  setAppState("active");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("askForStoreReviewIfDue", () => {
  it("asks a second after the call, never inside it", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(999);
    expect(app.requestReview).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("spends the ask once the prompt returns: the time of the call, then onAsked", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.storedLastAskedAt()).toBe(NOW.getTime());
    expect(app.onAsked).toHaveBeenCalledOnce();
  });

  it("asks again 122 days after the last ask, and not a day sooner", async () => {
    const lastAskedAt = new Date("2026-07-01T18:00:00.000Z").getTime();
    const daySooner = appStoreReview({ lastAskedAt: lastAskedAt + DAY_MS });
    const onTheDay = appStoreReview({ lastAskedAt });

    daySooner.askForStoreReviewIfDue();
    onTheDay.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(daySooner.requestReview).not.toHaveBeenCalled();
    expect(onTheDay.requestReview).toHaveBeenCalledOnce();
  });

  it("asks no one the app does not find eligible", async () => {
    const app = appStoreReview({ isEligible: () => false });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("decides at the call, so a moment that stops being eligible within the second still asks", async () => {
    let isEligible = true;
    const app = appStoreReview({ isEligible: () => isEligible });

    app.askForStoreReviewIfDue();
    isEligible = false;
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("schedules one ask for a second call within the second, as a double tap makes", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(300);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(2000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("spends nothing when the app has left the foreground within the second, and asks at the next call", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    setAppState("background");
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAskedAt()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    setAppState("active");
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("spends nothing where the store has no prompt, as on TestFlight", async () => {
    const app = appStoreReview({ isAvailable: false });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAskedAt()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();
  });

  it("spends nothing when the prompt throws, and asks at the next call", async () => {
    const app = appStoreReview({
      requestReview: async () => {
        throw new Error("No active window scene");
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.storedLastAskedAt()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("leaves no unhandled rejection when the app's storage.write throws, and asks at the next call", async () => {
    let unhandledCount = 0;
    const record = () => {
      unhandledCount += 1;
    };
    process.on("unhandledRejection", record);
    let isStorageDown = true;
    const app = appStoreReview({
      write: () => {
        if (isStorageDown) {
          throw new Error("storage is full");
        }
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    // Node reports a rejection nothing handled after the microtask queue drains.
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", record);

    expect(unhandledCount).toBe(0);
    expect(app.onAsked).not.toHaveBeenCalled();

    vi.useFakeTimers({ now: NOW });
    isStorageDown = false;
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("keeps the ask spent when onAsked throws, and rethrows its error on a later task", async () => {
    const trackingBug = new Error("tracking is down");
    const app = appStoreReview({
      onAsked: () => {
        throw trackingBug;
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.storedLastAskedAt()).toBe(NOW.getTime());
    expect(() => vi.runOnlyPendingTimers()).toThrow(trackingBug);

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("asks once in the 122 days after an ask", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });
});
