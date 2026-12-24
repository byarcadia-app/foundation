import { screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

import { springConfig } from "./spring.ts";

async function renderSuccess(launch: Parameters<typeof launchApp>[0] & { isHeld?: boolean } = {}) {
  const app = await launchApp(launch);
  if (launch.isHeld) {
    app.holdAnimations();
  }
  await app.renderInApp(
    <app.ui.SuccessMotion testID="success">
      <app.View testID="child" />
    </app.ui.SuccessMotion>,
  );
  const style = () => app.styleOf(screen.getByTestId("success"));
  return { app, style };
}

describe("SuccessMotion", () => {
  test("starts its view hidden and small", async () => {
    const { style } = await renderSuccess({ isHeld: true });

    expect(style()).toEqual({ opacity: 0, transform: [{ scale: 0.6 }] });
    expect(screen.getByTestId("child")).toBeDefined();
  });

  test("pops its view to full size on a spring that bounces", async () => {
    const { app, style } = await renderSuccess();

    expect(style()).toEqual({ opacity: 1, transform: [{ scale: 1 }] });
    expect(app.startedAnimations).toEqual([
      {
        kind: "spring",
        target: 1,
        // Reanimated's own setting may still hold the launch value, so the live one decides alone.
        config: { ...springConfig({ damping: 0.6 }), reduceMotion: "never" },
      },
    ]);
  });

  test("only fades under Reduce Motion", async () => {
    const { app, style } = await renderSuccess({ isReduceMotionEnabled: true, isHeld: true });

    expect(style()).toEqual({ opacity: 0, transform: [] });
    expect(app.startedAnimations).toMatchObject([
      { kind: "timing", target: 1, config: { duration: 200, reduceMotion: "never" } },
    ]);
  });
});
