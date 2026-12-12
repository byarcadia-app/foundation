import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { appStateListenerCount, moveAppTo } from "#test/react-native.ts";

import { useNow } from "./index.ts";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useNow", () => {
  it("starts on the present", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));

    const { result } = renderHook(() => useNow());

    expect(result.current.toISOString()).toBe("2026-11-05T10:15:20.000Z");
  });

  it("renews at the turn of the minute from a mid-minute start, and again a minute later", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));
    const { result } = renderHook(() => useNow());

    act(() => {
      vi.advanceTimersByTime(39_999);
    });
    expect(result.current.toISOString()).toBe("2026-11-05T10:15:20.000Z");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toISOString()).toBe("2026-11-05T10:16:00.000Z");

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.toISOString()).toBe("2026-11-05T10:17:00.000Z");
  });

  it("renews when the app returns to the foreground after hours away", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));
    const { result } = renderHook(() => useNow());
    act(() => {
      moveAppTo("background");
    });

    // A suspended app runs no timer: the clock moves, no tick fires.
    vi.setSystemTime(new Date("2026-11-05T14:02:10.000Z"));
    expect(result.current.toISOString()).toBe("2026-11-05T10:15:20.000Z");

    act(() => {
      moveAppTo("active");
    });
    expect(result.current.toISOString()).toBe("2026-11-05T14:02:10.000Z");
  });

  it("realigns the timer to the minute after a return to the foreground", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));
    const { result } = renderHook(() => useNow());
    vi.setSystemTime(new Date("2026-11-05T10:15:50.000Z"));
    act(() => {
      moveAppTo("active");
    });

    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(result.current.toISOString()).toBe("2026-11-05T10:16:00.000Z");
  });

  it("leaves the value alone when the app moves to the background", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));
    const { result } = renderHook(() => useNow());
    vi.setSystemTime(new Date("2026-11-05T10:15:30.000Z"));

    act(() => {
      moveAppTo("background");
    });

    expect(result.current.toISOString()).toBe("2026-11-05T10:15:20.000Z");
  });

  it("removes its timer and its listener once unmounted", () => {
    vi.setSystemTime(new Date("2026-11-05T10:15:20.000Z"));
    const { unmount } = renderHook(() => useNow());
    expect(appStateListenerCount()).toBe(1);
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(appStateListenerCount()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});
