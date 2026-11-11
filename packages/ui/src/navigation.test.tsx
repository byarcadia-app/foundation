import { act, render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { createFakeRouter } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

describe("goBackOrHome", () => {
  test("goes back when the router can", async () => {
    const { ui } = await launchApp();
    const router = createFakeRouter();

    ui.goBackOrHome(router);

    expect(router.navigations).toEqual([{ to: "back" }]);
  });

  test("replaces to the root when nothing is under the screen", async () => {
    const { ui } = await launchApp();
    const router = createFakeRouter();
    router.hasHistory = false;

    render(<router.Host />);
    act(() => {
      ui.goBackOrHome(router);
    });

    expect(router.navigations).toEqual([{ to: "replace", href: "/" }]);
  });

  test("replaces to the home href the app gives", async () => {
    const { ui } = await launchApp();
    const router = createFakeRouter();
    router.hasHistory = false;

    render(<router.Host />);
    act(() => {
      ui.goBackOrHome(router, "/(tabs)/home");
    });

    expect(router.navigations).toEqual([{ to: "replace", href: "/(tabs)/home" }]);
  });
});

describe("useGoBackOrHome", () => {
  test("goes back or home on the router UiProvider holds", async () => {
    const app = await launchApp();
    app.router.hasHistory = false;
    let goBackOrHome: (() => void) | undefined;
    const Probe = () => {
      goBackOrHome = app.ui.useGoBackOrHome("/home");
      return null;
    };

    await app.renderInApp(<Probe />);
    act(() => {
      goBackOrHome?.();
    });

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/home" }]);
  });
});
