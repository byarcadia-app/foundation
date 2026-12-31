import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

/** Lets the rejected call settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

type Launch = { value: boolean; calls?: string[]; failure?: Error };

const renderSwitch = (app: App, { value, calls = [], failure }: Launch) =>
  app.renderInApp(
    <app.ui.UsageSwitch
      label="Share anonymous usage"
      hint="Helps make the app better"
      value={value}
      onTurnOn={async () => {
        calls.push("on");
        if (failure !== undefined) {
          throw failure;
        }
      }}
      onTurnOff={async () => {
        calls.push("off");
        if (failure !== undefined) {
          throw failure;
        }
      }}
    />,
  );

describe("UsageSwitch", () => {
  test("is one switch for VoiceOver, showing the stored value", async () => {
    const app = await launchApp();

    await renderSwitch(app, { value: true });

    const toggle = screen.getByRole("switch", { name: "Share anonymous usage" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(toggle.getAttribute("aria-description")).toBe("Helps make the app better");
  });

  test("passes testID to the row", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.UsageSwitch
        testID="settings.usage"
        label="Share anonymous usage"
        value={false}
        onTurnOn={() => Promise.resolve()}
        onTurnOff={() => Promise.resolve()}
      />,
    );

    expect(screen.getByTestId("settings.usage")).toBe(screen.getByRole("switch"));
  });

  test("hands offColors to its switch", async () => {
    const app = await launchApp();
    app.setCSSVariables({
      light: { "--color-surface-tertiary": "tertiary-in-light" },
      dark: {},
    });

    await app.renderInApp(
      <app.ui.UsageSwitch
        label="Share anonymous usage"
        offColors={{ track: "--color-surface-tertiary" }}
        value={false}
        onTurnOn={() => Promise.resolve()}
        onTurnOff={() => Promise.resolve()}
      />,
    );

    expect(screen.getByTestId("switch").dataset.color).toBe("tertiary-in-light");
  });

  test("hands onColors to its switch", async () => {
    const app = await launchApp();
    app.setCSSVariables({ light: { "--color-foreground": "ink-in-light" }, dark: {} });

    await app.renderInApp(
      <app.ui.UsageSwitch
        label="Share anonymous usage"
        onColors={{ track: "--color-foreground" }}
        value
        onTurnOn={() => Promise.resolve()}
        onTurnOff={() => Promise.resolve()}
      />,
    );

    expect(screen.getByTestId("switch").dataset.color).toBe("ink-in-light");
  });

  test("turns on from off and off from on", async () => {
    const app = await launchApp();
    const calls: string[] = [];

    const { unmount } = await renderSwitch(app, { value: false, calls });
    fireEvent.click(screen.getByRole("switch"));
    unmount();
    await renderSwitch(app, { value: true, calls });
    fireEvent.click(screen.getByRole("switch"));

    expect(calls).toEqual(["on", "off"]);
  });

  test("reports a call that rejects as ui.usageSwitch.turnOn or turnOff", async () => {
    const app = await launchApp();
    const failure = new Error("offline");

    const { unmount } = await renderSwitch(app, { value: false, failure });
    fireEvent.click(screen.getByRole("switch"));
    await settle();
    unmount();
    await renderSwitch(app, { value: true, failure });
    fireEvent.click(screen.getByRole("switch"));
    await settle();

    expect(app.errors.reported).toEqual([
      { cause: failure, operation: "ui.usageSwitch.turnOn" },
      { cause: failure, operation: "ui.usageSwitch.turnOff" },
    ]);
  });

  test("reports a call that throws before it returns a promise", async () => {
    const app = await launchApp();
    const failure = new Error("not configured");

    await app.renderInApp(
      <app.ui.UsageSwitch
        label="Share anonymous usage"
        value={false}
        onTurnOn={() => {
          throw failure;
        }}
        onTurnOff={() => Promise.resolve()}
      />,
    );
    fireEvent.click(screen.getByRole("switch"));

    expect(app.errors.reported).toEqual([{ cause: failure, operation: "ui.usageSwitch.turnOn" }]);
  });
});
