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

  it("drops the days up to the last ask, and never counts the day of the ask", () => {
    const app = appStoreReview({
      daysOpenedCount: 2,
      daysOpened: ["2026-09-30", "2026-10-01"],
      lastAsk: { at: DAY_ONE.getTime(), count: 1 },
    });

    app.watchDaysOpened();
    expect(app.storedDaysOpened()).toEqual(["2026-09-30", "2026-10-01"]);

    vi.setSystemTime(dayAt(1));
    changeAppState("active");
    expect(app.storedDaysOpened()).toEqual(["2026-10-02"]);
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
    const app = appStoreReview({ daysOpenedCount: 3, daysOpened: ["2026-09-01"] });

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

  it("counts the day of the call, so an app that never watches still asks", async () => {
    const app = appStoreReview({ daysOpenedCount: 2 });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).not.toHaveBeenCalled();
    expect(app.storedDaysOpened()).toEqual(["2026-10-01"]);

    vi.setSystemTime(dayAt(1));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("waits for the count again after an ask, however long ago it was", async () => {
    const app = appStoreReview({
      daysOpenedCount: 2,
      daysOpened: ["2026-08-01", "2026-08-02"],
      lastAsk: { at: new Date(2026, 7, 2, 12).getTime(), count: 1 },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).not.toHaveBeenCalled();

    vi.setSystemTime(dayAt(1));
    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);
    expect(app.requestReview).toHaveBeenCalledOnce();
  });

  it("reports a throwing days write as daysOpened, and the day still counts for the ask", async () => {
    const cause = new Error("days write failed");
    const onError = vi.fn();
    const app = appStoreReview({
      onError,
      daysOpenedStorage: {
        write: () => {
          throw cause;
        },
      },
    });

    app.askForStoreReviewIfDue();
    await vi.advanceTimersByTimeAsync(1000);

    expect(onError).toHaveBeenCalledExactlyOnceWith(cause, { operation: "daysOpened" });
    expect(app.requestReview).toHaveBeenCalledOnce();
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
});
