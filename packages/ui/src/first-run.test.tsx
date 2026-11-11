import { render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

describe("createRedirectSystemPath", () => {
  test("sends a cold link to the gate before onboarding", async () => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => false });

    expect(redirectSystemPath({ path: "myapp://entry/42", initial: true })).toBe("/");
  });

  test("drops a warm link before onboarding", async () => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => false });

    expect(redirectSystemPath({ path: "myapp://entry/42", initial: false })).toBeNull();
  });

  test("lets a link through after onboarding, cold or warm", async () => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => true });

    expect(redirectSystemPath({ path: "myapp://entry/42", initial: true })).toBe(
      "myapp://entry/42",
    );
    expect(redirectSystemPath({ path: "myapp://entry/42", initial: false })).toBe(
      "myapp://entry/42",
    );
  });

  test("sends a cold link to the gate href the app gives", async () => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({
      isComplete: () => false,
      gateHref: "/gate",
    });

    expect(redirectSystemPath({ path: "myapp://entry/42", initial: true })).toBe("/gate");
  });

  test("reads the flag for each link, never once", async () => {
    const { ui } = await launchApp();
    let isComplete = false;
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => isComplete });

    isComplete = true;

    expect(redirectSystemPath({ path: "/entry", initial: false })).toBe("/entry");
  });
});

describe("FirstRunGate", () => {
  test("replaces with the first-run href before onboarding", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.FirstRunGate isComplete={() => false} firstRunHref="/intro" homeHref="/home" />,
    );

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/intro" }]);
  });

  test("replaces with the home href after onboarding", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.FirstRunGate isComplete={() => true} firstRunHref="/intro" homeHref="/home" />,
    );

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/home" }]);
  });

  test("replaces once under StrictMode, which runs the layout effect twice", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.FirstRunGate isComplete={() => false} firstRunHref="/intro" homeHref="/home" />,
      { strict: true },
    );

    expect(app.router.navigations).toEqual([{ to: "replace", href: "/intro" }]);
  });

  test("renders nothing", async () => {
    const app = await launchApp();

    const { container } = await app.renderInApp(
      <app.ui.FirstRunGate isComplete={() => true} firstRunHref="/intro" homeHref="/home" />,
    );

    expect(container.textContent).toBe("");
  });

  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() =>
      render(<ui.FirstRunGate isComplete={() => true} firstRunHref="/intro" homeHref="/home" />),
    ).toThrow(/FirstRunGate is used outside UiProvider/);
  });
});
