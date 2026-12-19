import { act, render, screen } from "@testing-library/react";
import { createContext } from "react";
import { describe, expect, test } from "vite-plus/test";

import {
  alertLabels,
  createFakeGlassEffect,
  createFakeHaptics,
  createFakeRouter,
  createFakeSymbols,
} from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

const SAVE = "Save";

type App = Awaited<ReturnType<typeof launchApp>>;

/** Renders `UiProviders` over a button of the Package, once iOS has answered the settings' reads. */
async function renderProviders(app: App, toastPlacement?: "top" | "bottom") {
  const haptics = createFakeHaptics();
  render(
    <app.ui.UiProviders
      haptics={haptics}
      glassEffect={createFakeGlassEffect()}
      symbols={createFakeSymbols()}
      router={createFakeRouter()}
      headerShownContext={createContext(false)}
      labels={alertLabels}
      {...(toastPlacement === undefined ? {} : { toastPlacement })}>
      <app.ui.Button>
        <app.ui.Button.Label>{SAVE}</app.ui.Button.Label>
      </app.ui.Button>
    </app.ui.UiProviders>,
  );
  await act(async () => {});
  return haptics;
}

describe("UiProviders", () => {
  test("nests the gesture root, the keyboard, HeroUI and UiProvider, outermost first", async () => {
    const app = await launchApp();

    await renderProviders(app);

    const root = screen.getByTestId("gesture-root");
    expect(root.dataset.style).toBe(JSON.stringify({ flex: 1 }));
    const keyboard = screen.getByTestId("keyboard-provider");
    expect(keyboard.parentElement).toBe(root);
    expect(screen.getByTestId("heroui-provider").parentElement).toBe(keyboard);
    expect(screen.getByRole("button", { name: "Save" })).toBeDefined();
  });

  test("hands HeroUI the toast placement, and no toast config without one", async () => {
    const app = await launchApp();

    await renderProviders(app, "bottom");
    expect(app.renderedProviderConfigs.at(-1)).toEqual({
      toast: { defaultProps: { placement: "bottom" } },
    });

    const next = await launchApp();
    await renderProviders(next);
    expect(next.renderedProviderConfigs.at(-1)).toEqual({});
  });

  test("turns HeroUI's animations off while Reduce Motion is on", async () => {
    const app = await launchApp();

    await renderProviders(app, "bottom");
    act(() => {
      app.setSystemSetting("reduceMotionChanged", true);
    });

    expect(app.renderedProviderConfigs.at(-1)).toEqual({
      toast: { defaultProps: { placement: "bottom" } },
      animation: "disable-all",
    });
  });
});
