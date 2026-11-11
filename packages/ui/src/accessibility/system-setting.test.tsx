import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { launchAccessibility } from "#test/accessibility-session.ts";
import { launchApp } from "#test/session.tsx";

const readFailure = new Error("accessibility service unavailable");

afterEach(() => {
  vi.useRealTimers();
});

/** The stand-in `AccessibilityInfo` the Package reads, loaded after a launch so it is the same instance. */
async function accessibilityInfo() {
  const { AccessibilityInfo } = await import("#test/react-native.tsx");
  return AccessibilityInfo;
}

describe("a rejected read of a system setting", () => {
  test("keeps the last known value and reaches onError as reduceTransparency", async () => {
    const app = await launchApp({ isReduceTransparencyEnabled: true });
    const info = await accessibilityInfo();
    let isReduceTransparency: boolean | undefined;
    const Probe = () => {
      isReduceTransparency = app.ui.useReduceTransparency();
      return null;
    };
    const first = await app.renderInApp(<Probe />);
    first.unmount();
    vi.spyOn(info, "isReduceTransparencyEnabled").mockRejectedValue(readFailure);

    await app.renderInApp(<Probe />);

    expect(isReduceTransparency).toBe(true);
    expect(app.errors.reported).toEqual([{ cause: readFailure, operation: "reduceTransparency" }]);
  });

  test("reaches onError as reduceMotion", async () => {
    const app = await launchApp();
    const info = await accessibilityInfo();
    vi.spyOn(info, "isReduceMotionEnabled").mockRejectedValue(readFailure);
    const Probe = () => {
      app.ui.useReduceMotion();
      return null;
    };

    await app.renderInApp(<Probe />);

    expect(app.errors.reported).toEqual([{ cause: readFailure, operation: "reduceMotion" }]);
  });

  test("is rethrown on a later task when no UiProvider holds an onError", async () => {
    const app = await launchAccessibility();
    const info = await accessibilityInfo();
    vi.spyOn(info, "isReduceMotionEnabled").mockRejectedValue(readFailure);
    vi.useFakeTimers({ toFake: ["setTimeout"] });

    renderHook(() => app.useReduceMotion());
    await act(async () => {});

    expect(() => vi.runOnlyPendingTimers()).toThrow(readFailure);
  });
});
