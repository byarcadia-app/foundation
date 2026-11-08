import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchAccessibility } from "#test/accessibility-session.ts";

describe("useReduceTransparency", () => {
  test("the session's first mount starts at false, before the system answers", async () => {
    const app = await launchAccessibility({ isReduceTransparencyEnabled: true });

    const { result } = renderHook(() => app.useReduceTransparency());

    expect(result.current).toBe(false);
    await act(async () => {});
  });

  test("the system's answer replaces false", async () => {
    const app = await launchAccessibility({ isReduceTransparencyEnabled: true });

    const { result } = renderHook(() => app.useReduceTransparency());
    await act(async () => {});

    expect(result.current).toBe(true);
  });

  test("follows a change while mounted", async () => {
    const app = await launchAccessibility();
    const { result } = renderHook(() => app.useReduceTransparency());
    await act(async () => {});

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", true);
    });

    expect(result.current).toBe(true);
  });

  test("stops listening once unmounted", async () => {
    const app = await launchAccessibility();
    const { unmount } = renderHook(() => app.useReduceTransparency());
    await act(async () => {});

    unmount();

    expect(app.listenerCount("reduceTransparencyChanged")).toBe(0);
  });

  test("a later mount starts from the last value the session read, so it shows no glass first", async () => {
    const app = await launchAccessibility({ isReduceTransparencyEnabled: true });
    const first = renderHook(() => app.useReduceTransparency());
    await act(async () => {});
    first.unmount();

    const { result } = renderHook(() => app.useReduceTransparency());

    expect(result.current).toBe(true);
    await act(async () => {});
  });
});
