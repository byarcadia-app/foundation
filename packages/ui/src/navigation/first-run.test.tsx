import { render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

/** `address` in both forms of a development launch link, which the router unwraps in every build. */
const launchLinks = (address: string): string[] => [
  `myapp://expo-development-client/?url=${encodeURIComponent(address)}`,
  `myapp://x?__expo_url=${encodeURIComponent(address)}`,
];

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

  test.each([
    ...[
      "http://[",
      "http://[/x",
      "https://[/x?y=1",
      "http://",
      "http://a b/x",
      "http://%/x",
      "http://a:port/x",
      // The router's second parse, of the path alone, fails on these.
      "http://a.example///[",
      "myapp://///[",
    ].flatMap(launchLinks),
    "http://[/x",
    "myapp://///[",
  ])("opens the start for %s when cold, and drops it when warm", async (path) => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({
      isComplete: () => true,
      gateHref: "/gate",
    });

    expect(redirectSystemPath({ path, initial: true })).toBe("/gate");
    expect(redirectSystemPath({ path, initial: false })).toBeNull();
  });

  test("drops a link only the open app cannot read, and lets it through when cold", async () => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => true });
    const path = "my_app://http://[";

    expect(redirectSystemPath({ path, initial: true })).toBe(path);
    expect(redirectSystemPath({ path, initial: false })).toBeNull();
  });

  test.each([
    ...[
      "http://10.0.0.5:8081",
      "http://10.0.0.5:8081/--/entry/42?a=%",
      "myapp://entry/42",
      "",
    ].flatMap(launchLinks),
    "myapp://",
    "myapp:///",
    "myapp://expo-development-client/",
    "myapp://entry/a b?note=100%",
    "myapp://entry/42?next=http%3A%2F%2F%5B",
    "myapp://login?__expo_disable_fab=1",
    "my_app://entry/42",
    "myapp://[",
    "https://example.com/entry/42?a=1#b",
    "https://u.expo.dev/x",
    "/entry/42?a=1",
    "entry/42",
    "",
  ])("lets %s through as it is", async (path) => {
    const { ui } = await launchApp();
    const redirectSystemPath = ui.createRedirectSystemPath({ isComplete: () => true });

    expect(redirectSystemPath({ path, initial: true })).toBe(path);
    expect(redirectSystemPath({ path, initial: false })).toBe(path);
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
