import { act, fireEvent, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

/** Lets the rejected promise settle. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));

const renderRow = (app: App) =>
  app.renderInApp(
    <app.ui.LanguageRow
      title="App language"
      value="Polski"
      isStacked={false}
      labels={{ opensOutside: "Opens outside the app" }}
    />,
  );

describe("LanguageRow", () => {
  test("is one link naming the language, with the hint that it leaves the app", async () => {
    const app = await launchApp();

    await renderRow(app);

    const row = screen.getByRole("link", { name: "App language, Polski" });
    expect(row.getAttribute("aria-description")).toBe("Opens outside the app");
  });

  test("opens the app's page in Settings", async () => {
    const app = await launchApp();

    await renderRow(app);
    fireEvent.click(screen.getByRole("link"));
    await settle();

    expect(app.openedSettings()).toBe(1);
    expect(app.errors.reported).toEqual([]);
  });

  test("reports a rejected openSettings as ui.languageRow.open", async () => {
    const app = await launchApp();
    const failure = new Error("cannot open");
    app.setSettingsFailure(failure);

    await renderRow(app);
    fireEvent.click(screen.getByRole("link"));
    await settle();

    expect(app.errors.reported).toEqual([{ cause: failure, operation: "ui.languageRow.open" }]);
  });

  test("drops a rejected openSettings without onError, since a rethrow would end the app", async () => {
    const app = await launchApp({ onError: "none" });
    app.setSettingsFailure(new Error("cannot open"));

    await renderRow(app);
    fireEvent.click(screen.getByRole("link"));
    await settle();

    expect(app.errors.reported).toEqual([]);
  });

  test("passes testID to the row", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.LanguageRow
        testID="settings.language"
        title="App language"
        value="Polski"
        isStacked={false}
        labels={{ opensOutside: "Opens outside the app" }}
      />,
    );

    expect(screen.getByTestId("settings.language")).toBe(screen.getByRole("link"));
  });

  test("passes classNames to the row", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.LanguageRow
        title="App language"
        value="Polski"
        isStacked={false}
        labels={{ opensOutside: "Opens outside the app" }}
        classNames={{ row: "min-h-[50px]", title: "leading-[23.8px]" }}
      />,
    );

    expect(screen.getByRole("link").className).toContain("min-h-[50px]");
    expect(screen.getByText("App language").className).toContain("leading-[23.8px]");
  });
});
