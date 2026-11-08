import { act, render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchAccessibility } from "#test/accessibility-session.ts";

describe("ReduceMotionBridge", () => {
  test.each([false, true])(
    "leaves Reanimated alone while the setting holds its launch value %s, so development logs no warning",
    async (isReduceMotionEnabled) => {
      const app = await launchAccessibility({ isReduceMotionEnabled });

      render(<app.ReduceMotionBridge />);
      await act(async () => {});

      expect(app.reducedMotionWarnings()).toEqual([]);
    },
  );

  test("carries Reduce Motion turned on after launch to Reanimated", async () => {
    const app = await launchAccessibility();
    render(<app.ReduceMotionBridge />);
    await act(async () => {});

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    expect(app.isReanimatedReducingMotion()).toBe(true);
  });

  test("carries Reduce Motion turned off after launch to Reanimated", async () => {
    const app = await launchAccessibility({ isReduceMotionEnabled: true });
    render(<app.ReduceMotionBridge />);
    await act(async () => {});

    act(() => {
      app.setSystemSetting("reduceMotionChanged", false);
    });

    expect(app.isReanimatedReducingMotion()).toBe(false);
  });

  test("hands Reanimated back its launch value once the setting returns to it", async () => {
    const app = await launchAccessibility({ isReduceMotionEnabled: true });
    render(<app.ReduceMotionBridge />);
    await act(async () => {});
    act(() => {
      app.setSystemSetting("reduceMotionChanged", false);
    });

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    expect(app.isReanimatedReducingMotion()).toBe(true);
  });

  test("unmounts its override once the setting returns to the launch value", async () => {
    const app = await launchAccessibility();
    render(<app.ReduceMotionBridge />);
    await act(async () => {});
    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    act(() => {
      app.setSystemSetting("reduceMotionChanged", false);
    });

    expect(app.mountedConfigCount()).toBe(0);
  });
});
