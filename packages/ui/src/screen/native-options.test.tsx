import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test } from "vite-plus/test";

import { alertLabels } from "#test/app-modules.tsx";
import { launchApp } from "#test/session.tsx";

async function setup() {
  const app = await launchApp({});
  app.setCSSVariables({
    light: {
      "--color-foreground": "the-foreground",
      "--color-accent": "the-accent",
      "--color-muted": "the-muted",
      "--color-overlay": "the-overlay",
    },
    dark: {},
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <app.ui.UiProvider
      haptics={app.haptics}
      glassEffect={app.glassEffect}
      symbols={app.symbols}
      router={app.router}
      headerShownContext={app.headerShownContext}
      labels={alertLabels}>
      {children}
    </app.ui.UiProvider>
  );
  const run = async <T,>(hook: () => T) => {
    const view = renderHook(hook, { wrapper });
    await act(async () => {});
    return view.result.current;
  };
  return { app, run };
}

describe("native bar options", () => {
  test("useBarOptions colours the title, back button and tint in the foreground", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useBarOptions())).toEqual({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: "the-foreground",
      headerTitleStyle: { color: "the-foreground" },
      headerLargeTitleStyle: { color: "the-foreground" },
    });
  });

  test("a clear bar shows the ground through it and draws no hairline", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useBarOptions({ variant: "clear" }))).toEqual({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: "the-foreground",
      headerTitleStyle: { color: "the-foreground" },
      headerLargeTitleStyle: { color: "the-foreground" },
      headerTransparent: true,
      headerShadowVisible: false,
    });
  });

  test("a sheet's bar and the screens under it stand on the overlay with no hairline", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useBarOptions({ variant: "sheet" }))).toEqual({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: "the-foreground",
      headerTitleStyle: { color: "the-foreground" },
      headerLargeTitleStyle: { color: "the-foreground" },
      headerStyle: { backgroundColor: "the-overlay" },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: "the-overlay" },
    });
  });

  test("a clear bar on a sheet paints the screens in the overlay and nothing behind the bar", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useBarOptions({ variant: "clear-sheet" }))).toEqual({
      headerBackButtonDisplayMode: "minimal",
      headerTintColor: "the-foreground",
      headerTitleStyle: { color: "the-foreground" },
      headerLargeTitleStyle: { color: "the-foreground" },
      headerTransparent: true,
      headerShadowVisible: false,
      contentStyle: { backgroundColor: "the-overlay" },
    });
  });

  test("useSearchBarOptions colours the search field from the theme", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useSearchBarOptions())).toEqual({
      headerSearchBarOptions: {
        tintColor: "the-accent",
        textColor: "the-foreground",
        hintTextColor: "the-muted",
      },
    });
  });
});

describe("barMaterial", () => {
  test("a bar over no scrolling content draws no material", async () => {
    const { app } = await setup();

    expect(app.ui.barMaterial(false, false)).toEqual({
      headerTransparent: false,
      headerBlurEffect: undefined,
    });
  });

  test("a covering bar takes a system blur below Liquid Glass", async () => {
    const { app } = await setup();

    expect(app.ui.barMaterial(true, false)).toEqual({
      headerTransparent: true,
      headerBlurEffect: "systemChromeMaterial",
    });
  });

  test("a covering bar takes no blur under Liquid Glass", async () => {
    const { app } = await setup();

    expect(app.ui.barMaterial(true, true)).toEqual({
      headerTransparent: true,
      headerBlurEffect: undefined,
    });
  });

  test("useBarMaterial reads whether Liquid Glass renders", async () => {
    const { app, run } = await setup();
    const material = await run(() => app.ui.useBarMaterial(true));
    const isGlass = await run(() => app.ui.useLiquidGlass());

    expect(material).toEqual(app.ui.barMaterial(true, isGlass));
  });
});

describe("useFormSheetOptions", () => {
  test("is a grabbed sheet as tall as its content on the theme's overlay", async () => {
    const { app, run } = await setup();

    expect(await run(() => app.ui.useFormSheetOptions({ cornerRadius: 34 }))).toEqual({
      presentation: "formSheet",
      sheetAllowedDetents: "fitToContents",
      sheetGrabberVisible: true,
      sheetCornerRadius: 34,
      contentStyle: { backgroundColor: "the-overlay" },
    });
  });

  test("rests at the app's detents", async () => {
    const { app, run } = await setup();
    const options = await run(() => app.ui.useFormSheetOptions({ detents: [0.6, 1] }));

    expect(options.sheetAllowedDetents).toEqual([0.6, 1]);
  });

  test("hides the grabber on the app's word", async () => {
    const { app, run } = await setup();
    const options = await run(() => app.ui.useFormSheetOptions({ hasGrabber: false }));

    expect(options.sheetGrabberVisible).toBe(false);
  });

  test("leaves the corner radius to the system without one", async () => {
    const { app, run } = await setup();

    expect((await run(() => app.ui.useFormSheetOptions())).sheetCornerRadius).toBeUndefined();
  });
});
