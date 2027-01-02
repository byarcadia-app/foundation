import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import type { FailureDayStorage } from "#src/index.ts";
import { appStoreReview } from "#test/app-store-review.ts";
import { setAppState } from "#test/react-native.ts";

// Local times, since the failure day is the device's calendar day.
const TODAY = new Date(2026, 9, 1, 12);
const TOMORROW = new Date(2026, 9, 2, 0, 5);

/** The entry of the app's storage, which outlives a factory as it does a relaunch. */
function appFailureDay() {
  let stored: string | null = null;

  return {
    read: () => stored,
    write: (day: string) => {
      stored = day;
    },
  } satisfies FailureDayStorage;
}

beforeEach(() => {
  vi.useFakeTimers({ now: TODAY });
  setAppState("active");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("noteFailure", () => {
  it("holds the ask for the rest of the day, and the next day asks", async () => {
    const app = appStoreReview();

    app.noteFailure();
    vi.setSystemTime(new Date(2026, 9, 1, 23, 59));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    vi.setSystemTime(TOMORROW);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("holds an ask already waiting for the prompt, and spends nothing", async () => {
    const app = appStoreReview();

    app.askForStoreReviewIfDue();
    app.noteFailure();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();
    expect(app.onAsked).not.toHaveBeenCalled();

    vi.setSystemTime(TOMORROW);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("holds a waiting ask when midnight falls between the failure and the prompt", async () => {
    const app = appStoreReview();

    vi.setSystemTime(new Date(2026, 9, 1, 23, 59, 59, 200));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(300);
    app.noteFailure();
    await vi.advanceTimersByTimeAsync(700);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("still counts the day as opened", () => {
    const app = appStoreReview({ daysOpenedCount: 2 });

    app.noteFailure();
    app.askForStoreReviewIfDue();

    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);
  });

  it("holds the ask after a relaunch on the same day, with a storage", async () => {
    const failureDayStorage = appFailureDay();
    appStoreReview({ failureDayStorage }).noteFailure();

    const relaunched = appStoreReview({ failureDayStorage });
    relaunched.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(failureDayStorage.read()).toBe("2026-10-01");
    expect(relaunched.requestReview).not.toHaveBeenCalled();

    vi.setSystemTime(TOMORROW);
    relaunched.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(relaunched.requestReview).toHaveBeenCalledOnce();
  });

  it("forgets the failure at a relaunch without a storage", async () => {
    appStoreReview().noteFailure();

    const relaunched = appStoreReview();
    relaunched.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(relaunched.requestReview).toHaveBeenCalledOnce();
  });

  it("writes a day once", () => {
    const write = vi.fn();
    const app = appStoreReview({ failureDayStorage: { read: () => null, write } });

    app.noteFailure();
    app.noteFailure();

    expect(write).toHaveBeenCalledExactlyOnceWith("2026-10-01");
  });

  it("writes a day again at the next noteFailure after a write that threw", () => {
    const write = vi.fn<(day: string) => void>().mockImplementationOnce(() => {
      throw new Error("storage is full");
    });
    const app = appStoreReview({
      failureDayStorage: { read: () => null, write },
      onError: () => {},
    });

    app.noteFailure();
    app.noteFailure();

    expect(write).toHaveBeenCalledTimes(2);
  });

  it("ends when onError notes the failure of its own write", () => {
    const storageBug = new Error("storage is full");
    const write = vi.fn(() => {
      throw storageBug;
    });
    const onError = vi.fn(() => {
      app.noteFailure();
    });
    const app = appStoreReview({ failureDayStorage: { read: () => null, write }, onError });

    app.noteFailure();

    expect(write).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledExactlyOnceWith(storageBug, { operation: "failureDay" });
  });

  it("keeps the failure day when its write throws, and rethrows on a later task without onError", async () => {
    const storageBug = new Error("storage is full");
    const app = appStoreReview({
      failureDayStorage: {
        read: () => null,
        write: () => {
          throw storageBug;
        },
      },
    });

    expect(() => app.noteFailure()).not.toThrow();
    expect(() => vi.runOnlyPendingTimers()).toThrow(storageBug);

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("asks nothing while the storage cannot be read, and reports it as failureDay", async () => {
    const storageBug = new Error("storage is closed");
    const onError = vi.fn();
    const app = appStoreReview({
      failureDayStorage: {
        read: () => {
          throw storageBug;
        },
        write: () => {},
      },
      onError,
    });

    expect(() => app.askForStoreReviewIfDue()).not.toThrow();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(storageBug, { operation: "failureDay" });
    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();
  });

  it("reports a read that throws before the prompt, spends nothing, and asks at the next call", async () => {
    const storageBug = new Error("storage is closed");
    const onError = vi.fn();
    let isClosed = false;
    const app = appStoreReview({
      failureDayStorage: {
        read: () => {
          if (isClosed) {
            throw storageBug;
          }
          return null;
        },
        write: () => {},
      },
      onError,
    });

    app.askForStoreReviewIfDue();
    isClosed = true;
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(storageBug, { operation: "failureDay" });
    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedLastAsk()).toBeNull();

    isClosed = false;
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });
});
