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

  it("spends nothing when the prompt rejects, reports it as requestReview, and asks at the next call", async () => {
    const platformError = new Error("No active window scene");
    const onError = vi.fn();
    const app = appStoreReview({
      requestReview: async () => {
        throw platformError;
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(platformError, { operation: "requestReview" });
    expect(app.storedLastAskedAt()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("drops a rejecting prompt without onError, and asks at the next call", async () => {
    const app = appStoreReview({
      requestReview: async () => {
        throw new Error("Play's review flow failed");
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(() => vi.runOnlyPendingTimers()).not.toThrow();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("reports a rejecting isAvailableAsync as isAvailable, asks nothing, and asks at the next call", async () => {
    const sdkError = new Error("Play Store is unreachable");
    const onError = vi.fn();
    let isDown = true;
    const app = appStoreReview({
      isAvailableAsync: async () => {
        if (isDown) {
          throw sdkError;
        }
        return true;
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(sdkError, { operation: "isAvailable" });
    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAskedAt()).toBeNull();

    isDown = false;
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("drops a rejecting isAvailableAsync without onError, and asks at the next call", async () => {
    const isAvailableAsync = vi
      .fn<() => Promise<boolean>>()
      .mockRejectedValueOnce(new Error("Play Store is unreachable"))
      .mockResolvedValue(true);
    const app = appStoreReview({ isAvailableAsync });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(app.requestReview).not.toHaveBeenCalled();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("keeps the ask spent when storage.write throws: onAsked runs, onError hears write, the next call asks nothing", async () => {
    const storageBug = new Error("storage is full");
    const onError = vi.fn();
    const app = appStoreReview({
      write: () => {
        throw storageBug;
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(storageBug, { operation: "write" });
    expect(app.onAsked).toHaveBeenCalledOnce();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("asks again 122 days after an ask whose write threw", async () => {
    const app = appStoreReview({
      write: () => {
        throw new Error("storage is full");
      },
      onError: () => {},
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(121 * DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("rethrows a throwing storage.write on a later task without onError, leaves no unhandled rejection, and keeps the ask spent", async () => {
    let unhandledCount = 0;
    const record = () => {
      unhandledCount += 1;
    };
    process.on("unhandledRejection", record);
    const storageBug = new Error("storage is full");
    const app = appStoreReview({
      write: () => {
        throw storageBug;
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.onAsked).toHaveBeenCalledOnce();
    expect(() => vi.runOnlyPendingTimers()).toThrow(storageBug);

    // Node reports a rejection nothing handled after the microtask queue drains.
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off("unhandledRejection", record);
    expect(unhandledCount).toBe(0);

    vi.useFakeTimers({ now: NOW });
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("keeps the ask spent when onAsked throws, and rethrows its error on a later task without onError", async () => {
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

  it("reports a throwing onAsked as asked, and rethrows nothing", async () => {
    const trackingBug = new Error("tracking is down");
    const onError = vi.fn();
    const app = appStoreReview({
      onAsked: () => {
        throw trackingBug;
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(trackingBug, { operation: "asked" });
    expect(() => vi.runOnlyPendingTimers()).not.toThrow();
    expect(app.storedLastAskedAt()).toBe(NOW.getTime());
  });

  it("rethrows a throwing onError on a later task, and the ask still completes", async () => {
    const reporterBug = new Error("reporter is down");
    const app = appStoreReview({
      write: () => {
        throw new Error("storage is full");
      },
      onError: () => {
        throw reporterBug;
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.onAsked).toHaveBeenCalledOnce();
    expect(() => vi.runOnlyPendingTimers()).toThrow(reporterBug);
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
