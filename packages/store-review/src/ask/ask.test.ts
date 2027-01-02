import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { appStoreReview } from "#test/app-store-review.ts";
import { setAppState } from "#test/react-native.ts";

const NOW = new Date("2026-10-31T18:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

// Local times, since a gap counts the device's calendar days.
const askedAt = new Date(2026, 9, 1, 20);

function dayAfterAsk(days: number, hour = 12): Date {
  return new Date(2026, 9, 1 + days, hour);
}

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

  it("spends the ask once the prompt returns: the time of the call and its number, then onAsked", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.storedLastAsk()).toEqual({ at: NOW.getTime(), count: 1 });
    expect(app.onAsked).toHaveBeenCalledOnce();
  });

  it("asks no one the app does not find eligible", async () => {
    const app = appStoreReview({ isEligible: () => false });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("checks isEligible again before the prompt, and spends nothing on a no", async () => {
    let isEligible = true;
    const write = vi.fn();
    const app = appStoreReview({ isEligible: () => isEligible, write });

    app.askForStoreReviewIfDue();
    isEligible = false;
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    expect(app.onAsked).not.toHaveBeenCalled();

    isEligible = true;
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ count: 1 }));
  });

  it("checks isEligible after isAvailableAsync, right before the prompt", async () => {
    let isEligible = true;
    const app = appStoreReview({
      isEligible: () => isEligible,
      isAvailableAsync: async () => {
        isEligible = false;
        return true;
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();
  });

  it("reports an isEligible that throws before the prompt, spends nothing, and asks at the next call", async () => {
    const ruleBug = new Error("the rule is broken");
    const onError = vi.fn();
    let isBroken = false;
    const app = appStoreReview({
      isEligible: () => {
        if (isBroken) {
          throw ruleBug;
        }
        return true;
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    isBroken = true;
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(ruleBug, { operation: "isEligible" });
    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    isBroken = false;
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("rethrows an isEligible that throws before the prompt on a later task without onError", async () => {
    const ruleBug = new Error("the rule is broken");
    let isBroken = false;
    const app = appStoreReview({
      isEligible: () => {
        if (isBroken) {
          throw ruleBug;
        }
        return true;
      },
    });

    app.askForStoreReviewIfDue();
    isBroken = true;
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(() => vi.runOnlyPendingTimers()).toThrow(ruleBug);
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
    expect(app.storedLastAsk()).toBeNull();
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
    expect(app.storedLastAsk()).toBeNull();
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
    expect(app.storedLastAsk()).toBeNull();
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
    expect(app.storedLastAsk()).toBeNull();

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

  it("keeps the gap and the number of an ask whose write threw", async () => {
    const write = vi.fn(() => {
      throw new Error("storage is full");
    });
    const app = appStoreReview({ write, onError: () => {} });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(2 * DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();

    await vi.advanceTimersByTimeAsync(DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledTimes(2);
    expect(write).toHaveBeenLastCalledWith(expect.objectContaining({ count: 2 }));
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

    expect(app.storedLastAsk()).toEqual({ at: NOW.getTime(), count: 1 });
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
    expect(app.storedLastAsk()).toEqual({ at: NOW.getTime(), count: 1 });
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
});

describe("the days between asks", () => {
  it.each([
    { count: 1, gap: 3 },
    { count: 2, gap: 7 },
    { count: 3, gap: 30 },
    { count: 9, gap: 30 },
  ])("asks $gap days after ask $count, and not a day sooner", async ({ count, gap }) => {
    const app = appStoreReview({ lastAsk: { at: askedAt.getTime(), count } });

    vi.setSystemTime(dayAfterAsk(gap - 1, 23));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).not.toHaveBeenCalled();

    vi.setSystemTime(dayAfterAsk(gap, 7));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
    expect(app.storedLastAsk()).toEqual({ at: dayAfterAsk(gap, 7).getTime(), count: count + 1 });
  });

  it("asks on days 2, 5, 12 and 42 of an app opened every day, with two days opened", async () => {
    const app = appStoreReview({ daysOpenedCount: 2 });
    const askedOn: number[] = [];

    for (let day = 1; day <= 50; day += 1) {
      vi.setSystemTime(dayAfterAsk(day - 1));
      const before = app.requestReview.mock.calls.length;
      app.askForStoreReviewIfDue();
      await vi.advanceTimersByTimeAsync(1000);
      if (app.requestReview.mock.calls.length > before) {
        askedOn.push(day);
      }
    }

    expect(askedOn).toEqual([2, 5, 12, 42]);
  });

  it("asks nothing while the clock stands before the last ask", async () => {
    const app = appStoreReview({ lastAsk: { at: askedAt.getTime(), count: 1 } });

    vi.setSystemTime(dayAfterAsk(-10));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });
});
