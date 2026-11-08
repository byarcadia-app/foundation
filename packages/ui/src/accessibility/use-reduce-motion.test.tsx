import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchAccessibility } from "#test/accessibility-session.ts";

describe("useReduceMotion", () => {
  test("the session's first mount starts from the value Reanimated read at launch", async () => {
    const app = await launchAccessibility({ isReduceMotionEnabled: true });
    // Turned off after launch, before anything read it again.
    app.setSystemSetting("reduceMotionChanged", false);

    const { result } = renderHook(() => app.useReduceMotion());

    expect(result.current).toBe(true);
    await act(async () => {});
  });

  test("the system's answer replaces the launch value", async () => {
    const app = await launchAccessibility({ isReduceMotionEnabled: true });
    app.setSystemSetting("reduceMotionChanged", false);

    const { result } = renderHook(() => app.useReduceMotion());
    await act(async () => {});

    expect(result.current).toBe(false);
  });

  test("follows a change while mounted, which Reanimated's own hook never sees", async () => {
    const app = await launchAccessibility();
    const { result } = renderHook(() => app.useReduceMotion());
    await act(async () => {});

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    expect(result.current).toBe(true);
  });

  test("a change heard while the first read is in flight outlives the read's older answer", async () => {
    const app = await launchAccessibility();
    const { result } = renderHook(() => app.useReduceMotion());

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });
    await act(async () => {});

    expect(result.current).toBe(true);
  });

  test("stops listening once unmounted", async () => {
    const app = await launchAccessibility();
    const { unmount } = renderHook(() => app.useReduceMotion());
    await act(async () => {});

    unmount();

    expect(app.listenerCount("reduceMotionChanged")).toBe(0);
  });

  test("a later mount starts from the last value the session heard, not the launch value", async () => {
    const app = await launchAccessibility();
    const first = renderHook(() => app.useReduceMotion());
    await act(async () => {});
    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });
    first.unmount();

    const { result } = renderHook(() => app.useReduceMotion());

    expect(result.current).toBe(true);
    await act(async () => {});
  });
});
