import { act, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

async function renderWorking(
  launch: Parameters<typeof launchApp>[0] & { isStrict?: boolean } = {},
) {
  const app = await launchApp(launch);
  const view = await app.renderInApp(
    <app.ui.WorkingMotion testID="working">
      <app.View testID="child" />
    </app.ui.WorkingMotion>,
    { strict: launch.isStrict ?? false },
  );
  const style = () => app.styleOf(screen.getByTestId("working"));
  const turnReduceMotion = (isEnabled: boolean) => {
    act(() => {
      app.setSystemSetting("reduceMotionChanged", isEnabled);
    });
  };
  return { app, view, style, turnReduceMotion };
}

describe("WorkingMotion", () => {
  test.each([false, true])(
    "breathes its view in a loop with no end, strict %s",
    async (isStrict) => {
      const { app, style } = await renderWorking({ isStrict });

      expect(style()).toEqual({ transform: [{ scale: 1.04 }] });
      expect(app.runningLoopCount()).toBe(1);
      expect(screen.getByTestId("child")).toBeDefined();
    },
  );

  test("stops the loop once its view leaves the screen", async () => {
    const { app, view } = await renderWorking();

    view.unmount();

    expect(app.runningLoopCount()).toBe(0);
  });

  test("stands still under Reduce Motion", async () => {
    const { app, style } = await renderWorking({ isReduceMotionEnabled: true });

    expect(style()).toEqual({ transform: [{ scale: 1 }] });
    expect(app.runningLoopCount()).toBe(0);
    expect(app.startedAnimations).toEqual([]);
  });

  test("stops where it started once Reduce Motion is turned on", async () => {
    const { app, style, turnReduceMotion } = await renderWorking();

    turnReduceMotion(true);

    expect(style()).toEqual({ transform: [{ scale: 1 }] });
    expect(app.runningLoopCount()).toBe(0);
  });

  test("starts the loop again once Reduce Motion is turned off", async () => {
    const { app, turnReduceMotion } = await renderWorking({ isReduceMotionEnabled: true });

    turnReduceMotion(false);

    expect(app.runningLoopCount()).toBe(1);
  });
});
