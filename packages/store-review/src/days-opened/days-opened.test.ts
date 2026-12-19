import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { appStoreReview } from "#test/app-store-review.ts";
import { appStateListenerCount, changeAppState, setAppState } from "#test/react-native.ts";

const DAY_MS = 24 * 60 * 60 * 1000;
// Local noon, so a day step never crosses a calendar day at a DST change.
const DAY_ONE = new Date(2026, 9, 1, 12);

function dayAt(offset: number): Date {
  return new Date(DAY_ONE.getTime() + offset * DAY_MS);
}

beforeEach(() => {
  vi.useFakeTimers({ now: DAY_ONE });
  setAppState("active");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("watchDaysOpened", () => {
  it("counts today at once, as the device's calendar day", () => {
    const app = appStoreReview({ daysOpenedCount: 3 });

    app.watchDaysOpened();

    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);
  });

  it("counts a day once, however often the app opens on it", () => {
    const app = appStoreReview({ daysOpenedCount: 3 });

    app.watchDaysOpened();
    vi.setSystemTime(new Date(2026, 9, 1, 23, 59));
    changeAppState("active");
    changeAppState("active");

    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);
  });

  it("counts a return to the foreground on a new day", () => {
    const app = appStoreReview({ daysOpenedCount: 3 });
    app.watchDaysOpened();

    changeAppState("background");
    vi.setSystemTime(dayAt(1));
    changeAppState("active");

    expect(app.storedDaysOpened()).toEqual(["2026-10-01", "2026-10-02"]);
  });

  it("counts nothing while the app moves to the background or becomes inactive", () => {
    const app = appStoreReview({ daysOpenedCount: 3 });
    app.watchDaysOpened();

    vi.setSystemTime(dayAt(1));
    changeAppState("background");
    changeAppState("inactive");

    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);
  });

  it("stops the list at the count", () => {
    const write = vi.fn();
    const app = appStoreReview({ daysOpenedCount: 2, daysOpened: ["2026-09-01", "2026-09-02"] });
    const unwatch = app.watchDaysOpened();
    vi.setSystemTime(dayAt(5));
    changeAppState("active");
    unwatch();

    expect(app.storedDaysOpened()).toEqual(["2026-09-01", "2026-09-02"]);
    expect(write).not.toHaveBeenCalled();
  });

  it("stops listening once unsubscribed", () => {
    const app = appStoreReview({ daysOpenedCount: 3 });
    const unwatch = app.watchDaysOpened();
    expect(appStateListenerCount()).toBe(1);

    unwatch();
    vi.setSystemTime(dayAt(1));
    changeAppState("active");

    expect(appStateListenerCount()).toBe(0);
    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);
  });

  it("records nothing and listens to nothing without daysOpened", () => {
    const app = appStoreReview();

    const unwatch = app.watchDaysOpened();
    unwatch();

    expect(appStateListenerCount()).toBe(0);
    expect(app.storedDaysOpened()).toEqual([]);
  });

  it("reports a throwing write as daysOpened, at launch and on a return, and keeps listening", () => {
    const onError = vi.fn();
    const write = vi.fn(() => {
      throw new Error("days write failed");
    });
    const app = appStoreReview({ daysOpenedCount: 3, onError, daysOpenedStorage: { write } });

    app.watchDaysOpened();
    vi.setSystemTime(dayAt(1));
    changeAppState("active");

    expect(write).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "daysOpened" });
  });

  it("reports a throwing read as daysOpened", () => {
    const onError = vi.fn();
    const app = appStoreReview({
      daysOpenedCount: 3,
      onError,
      daysOpenedStorage: {
        read: () => {
          throw new Error("days read failed");
        },
      },
    });

    app.watchDaysOpened();

    expect(onError).toHaveBeenCalledWith(expect.any(Error), { operation: "daysOpened" });
  });

  it("rethrows a throwing days storage on a later task without onError", async () => {
    const cause = new Error("days write failed");
    const app = appStoreReview({
      daysOpenedCount: 3,
      daysOpenedStorage: {
        write: () => {
          throw cause;
        },
      },
    });

    expect(() => app.watchDaysOpened()).not.toThrow();
    await expect(vi.advanceTimersByTimeAsync(0)).rejects.toBe(cause);
  });
});

describe("askForStoreReviewIfDue with daysOpened", () => {
  it("is not due below the count", async () => {
    const app = appStoreReview({ daysOpenedCount: 3, daysOpened: ["2026-09-01", "2026-09-02"] });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("is due once the count is reached", async () => {
    const app = appStoreReview({
      daysOpenedCount: 3,
      daysOpened: ["2026-09-01", "2026-09-02", "2026-09-03"],
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("is due on the day that reaches the count", async () => {
    const app = appStoreReview({ daysOpenedCount: 2, daysOpened: ["2026-09-30"] });
    app.watchDaysOpened();

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("waits on the days opened and the 122 days alone without isEligible", async () => {
    const app = appStoreReview({ daysOpenedCount: 2, daysOpened: ["2026-09-30"] });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).not.toHaveBeenCalled();

    app.watchDaysOpened();
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();

    vi.setSystemTime(dayAt(121));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();

    vi.setSystemTime(dayAt(123));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledTimes(2);
  });

  it("still waits for isEligible once the count is reached", async () => {
    const app = appStoreReview({
      daysOpenedCount: 1,
      daysOpened: ["2026-09-01"],
      isEligible: () => false,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).not.toHaveBeenCalled();
  });

  it("lets a throwing days read reach the caller", () => {
    const cause = new Error("days read failed");
    const app = appStoreReview({
      daysOpenedCount: 3,
      daysOpenedStorage: {
        read: () => {
          throw cause;
        },
      },
    });

    expect(() => app.askForStoreReviewIfDue()).toThrow(cause);
  });

  it("does not call isEligible below the count", () => {
    const isEligible = vi.fn(() => true);
    const app = appStoreReview({ daysOpenedCount: 3, daysOpened: [], isEligible });

    app.askForStoreReviewIfDue();

    expect(isEligible).not.toHaveBeenCalled();
  });

  it("keeps the 122 days between asks after the count is reached", async () => {
    const lastAskedAt = DAY_ONE.getTime() - 121 * DAY_MS;
    const app = appStoreReview({
      daysOpenedCount: 1,
      daysOpened: ["2026-09-01"],
      lastAskedAt,
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).not.toHaveBeenCalled();

    vi.setSystemTime(DAY_ONE.getTime() + DAY_MS);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("asks once, and not again before 122 days pass, with the count reached", async () => {
    const app = appStoreReview({ daysOpenedCount: 1, daysOpened: ["2026-09-01"] });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(app.requestReview).toHaveBeenCalledOnce();
  });
});
