import { act, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

async function renderEntrance(launch: Parameters<typeof launchApp>[0] & { isHeld?: boolean } = {}) {
  const app = await launchApp(launch);
  if (launch.isHeld) {
    app.holdAnimations();
  }
  await app.renderInApp(
    <app.ui.EntranceMotion testID="entrance">
      <app.View testID="child" />
    </app.ui.EntranceMotion>,
  );
  const style = () => app.styleOf(screen.getByTestId("entrance"));
  return { app, style };
}

describe("EntranceMotion", () => {
  test("starts its view hidden and a little below its place", async () => {
    const { style } = await renderEntrance({ isHeld: true });

    expect(style()).toEqual({ opacity: 0, transform: [{ translateY: 8 }] });
    expect(screen.getByTestId("child")).toBeDefined();
  });

  test("brings its view to its place on a spring", async () => {
    const { app, style } = await renderEntrance();

    expect(style()).toEqual({ opacity: 1, transform: [{ translateY: 0 }] });
    expect(app.startedAnimations.map(({ kind }) => kind)).toEqual(["spring"]);
  });

  test("only fades under Reduce Motion", async () => {
    const { app, style } = await renderEntrance({ isReduceMotionEnabled: true, isHeld: true });

    expect(style()).toEqual({ opacity: 0, transform: [] });
    expect(app.startedAnimations).toMatchObject([
      // Reanimated would skip an animation that follows the setting, and the view would pop in.
      { kind: "timing", target: 1, config: { duration: 200, reduceMotion: "never" } },
    ]);
  });

  test("stops moving once Reduce Motion is turned on", async () => {
    const { app, style } = await renderEntrance();

    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    expect(style()).toEqual({ opacity: 1, transform: [] });
  });
});
