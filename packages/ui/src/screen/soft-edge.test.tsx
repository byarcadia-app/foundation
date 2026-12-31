import { act, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, test } from "vite-plus/test";

import type { HeaderEdge } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;
type Launch = Parameters<typeof launchApp>[0];

const COLORS = {
  light: { "--color-background": "paper", "--color-overlay": "sheet" },
  dark: { "--color-background": "ink", "--color-overlay": "sheet-dark" },
};

const band = (): Element => screen.getByTestId("scroll-header-band");
const scrollView = (): Element => screen.getByTestId("scroll-view");
const hairline = (): Element | null => screen.queryByTestId("scroll-header-hairline");
const fade = (): Element | null => screen.queryByTestId("scroll-header-fade");

async function launchWithColors(launch: Launch): Promise<App> {
  const app = await launchApp(launch);
  app.setCSSVariables(COLORS);
  return app;
}

/** A floating screen under a `ScrollHeader`, with the header's own `headerEdge` where one is given. */
function listScreen({ ui }: App, headerEdge?: HeaderEdge, className?: string): ReactNode {
  return (
    <ui.ScreenLayout
      padding="standalone"
      headerMode="floating"
      {...(className === undefined ? {} : { className })}
      header={
        <ui.ScrollHeader title="Kraków" {...(headerEdge === undefined ? {} : { headerEdge })}>
          <span />
        </ui.ScrollHeader>
      }>
      <span />
    </ui.ScreenLayout>
  );
}

/** The colour the band stands on and the stops it fades through, as the views draw them. */
function paintOf(app: App): { solid: unknown; stops: unknown } {
  const drawn = fade();
  if (drawn === null) {
    throw new Error("no soft edge");
  }
  return {
    solid: app.styleOf(screen.getByTestId("scroll-header-soft")).backgroundColor,
    stops: app.styleOf(drawn).experimental_backgroundImage,
  };
}

const solidOf = (app: App) =>
  app.styleOf(screen.getByTestId("scroll-header-solid")).backgroundColor;

describe("a header's soft edge", () => {
  test("is off by default: the band is a blur that ends at a hairline", async () => {
    const app = await launchWithColors({});
    await app.renderInApp(<>{listScreen(app)}</>);

    expect(hairline()).not.toBeNull();
    expect(screen.getByTestId("blur-view")).toBeDefined();
    expect(fade()).toBeNull();
  });

  test("set on UiProvider, draws a fade with no hairline and no blur", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app)}</>);

    expect(fade()).not.toBeNull();
    expect(hairline()).toBeNull();
    expect(screen.queryByTestId("blur-view")).toBeNull();
  });

  test("a header's own headerEdge wins over UiProvider's, both ways", async () => {
    const soft = await launchWithColors({ headerEdge: "soft" });
    const first = await soft.renderInApp(<>{listScreen(soft, "hairline")}</>);
    expect(hairline()).not.toBeNull();
    expect(fade()).toBeNull();
    first.unmount();

    const plain = await launchWithColors({});
    await plain.renderInApp(<>{listScreen(plain, "soft")}</>);
    expect(hairline()).toBeNull();
    expect(fade()).not.toBeNull();
  });

  test("hides nothing at rest, and comes in over the band's 24 pt of scroll", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app)}</>);

    expect(app.styleOf(band()).opacity).toBe(0);

    app.scrollContent(scrollView(), 24);

    expect(app.styleOf(band()).opacity).toBe(1);
  });

  test("runs from 24 pt above the header's foot to 16 pt below it, with no gap under the solid part", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app)}</>);

    const drawn = fade();
    expect(drawn === null ? undefined : app.styleOf(drawn)).toMatchObject({
      bottom: -16,
      height: 40,
    });
    expect(app.styleOf(screen.getByTestId("scroll-header-soft")).bottom).toBe(23);
  });

  test("fades the screen's background from full to clear, and follows the theme", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app)}</>);

    const light = paintOf(app);
    expect(light.solid).toBe("paper");
    expect(light.stops).toMatch(/^linear-gradient\(to bottom, paper 0%, .*paper\/0 100%\)$/u);

    act(() => {
      app.paintTheme("dark");
    });

    const dark = paintOf(app);
    expect(dark.solid).toBe("ink");
    expect(dark.stops).toContain("ink 0%");
  });

  test("fades into the colour a screen's className gives it", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app, undefined, "bg-overlay")}</>);

    expect(paintOf(app).solid).toBe("sheet");
  });

  test.each([
    ["see-through", "sheet/0.5", "sheet"],
    ["clear", "sheet/0", "paper"],
    ["transparent", "transparent", "paper"],
  ])("stands on a whole colour where the screen's own is %s", async (_, own, ground) => {
    const app = await launchApp({ headerEdge: "soft" });
    const colors = { "--color-background": "paper", "--color-own": own };
    app.setCSSVariables({ light: colors, dark: colors });
    await app.renderInApp(<>{listScreen(app, undefined, "bg-own")}</>);

    const { solid, stops } = paintOf(app);
    expect(solid).toBe(ground);
    expect(stops).toContain(`(to bottom, ${ground} 0%`);
  });

  test("paints nothing where the theme sets no background", async () => {
    const app = await launchApp({ headerEdge: "soft" });
    await app.renderInApp(<>{listScreen(app)}</>);

    expect(paintOf(app)).toEqual({ solid: undefined, stops: undefined });
  });

  test("gives way to the solid band and its hairline under Reduce Transparency, live", async () => {
    const app = await launchWithColors({ headerEdge: "soft", isReduceTransparencyEnabled: true });
    await app.renderInApp(<>{listScreen(app)}</>);

    expect(screen.getByTestId("scroll-header-solid")).toBeDefined();
    expect(hairline()).not.toBeNull();
    expect(fade()).toBeNull();

    act(() => {
      app.setSystemSetting("reduceTransparencyChanged", false);
    });

    expect(hairline()).toBeNull();
    expect(fade()).not.toBeNull();
  });
});

describe("a sheet's soft edge", () => {
  test.each([
    ["the overlay without a className", undefined, "sheet"],
    ["the overlay under a clear className", "bg-transparent", "sheet"],
    ["the colour of its className", "bg-background", "paper"],
  ])("stands on %s, as the sheet's footer does", async (_, className, ground) => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="sheet"
        headerMode="floating"
        {...(className === undefined ? {} : { className })}
        header={<app.ui.ScrollHeader title="Terms" />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    const { solid, stops } = paintOf(app);
    expect(solid).toBe(ground);
    expect(stops).toContain(`(to bottom, ${ground} 0%`);
  });

  test("reaches SettingsSheet from UiProvider, in the sheet's own colour", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(
      <app.ui.SettingsSheet title="Settings" closeLabel="Close" onClose={() => {}}>
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(paintOf(app).solid).toBe("sheet");
    expect(hairline()).toBeNull();
  });

  test("headerEdge on SettingsSheet wins over UiProvider's", async () => {
    const app = await launchWithColors({ headerEdge: "soft" });
    await app.renderInApp(
      <app.ui.SettingsSheet closeLabel="Close" onClose={() => {}} headerEdge="hairline">
        <span />
      </app.ui.SettingsSheet>,
    );

    expect(hairline()).not.toBeNull();
    expect(fade()).toBeNull();
  });

  test.each([undefined, "Terms"])("SheetBand with the title %s takes headerEdge", async (title) => {
    const app = await launchWithColors({});
    await app.renderInApp(
      <app.ui.ScreenLayout
        padding="sheet"
        headerMode="floating"
        className="bg-overlay"
        header={
          <app.ui.SheetBand
            {...(title === undefined ? {} : { title })}
            closeLabel="Close"
            onClose={() => {}}
            headerEdge="soft"
          />
        }>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(paintOf(app).solid).toBe("sheet");
    expect(hairline()).toBeNull();
  });
});

describe("the solid band under Reduce Transparency", () => {
  test.each([
    ["a sheet without a className", "sheet", undefined, "sheet", "sheet-dark"],
    ["a sheet with a clear className", "sheet", "bg-transparent", "sheet", "sheet-dark"],
    ["a sheet with a colour of its own", "sheet", "bg-card", "card", "card-dark"],
    ["a screen without a className", "standalone", undefined, "paper", "ink"],
    ["a screen with a colour of its own", "standalone", "bg-card", "card", "card-dark"],
  ] as const)("stands on the ground of %s, over its hairline", async (...row) => {
    const [, padding, className, light, dark] = row;
    const app = await launchApp({ isReduceTransparencyEnabled: true });
    app.setCSSVariables({
      light: { ...COLORS.light, "--color-card": "card" },
      dark: { ...COLORS.dark, "--color-card": "card-dark" },
    });
    await app.renderInApp(
      <app.ui.ScreenLayout
        padding={padding}
        headerMode="floating"
        {...(className === undefined ? {} : { className })}
        header={<app.ui.ScrollHeader title="Terms" />}>
        <span />
      </app.ui.ScreenLayout>,
    );

    expect(solidOf(app)).toBe(light);
    expect(hairline()).not.toBeNull();

    act(() => {
      app.paintTheme("dark");
    });

    expect(solidOf(app)).toBe(dark);
  });

  test("is whole where the screen's own colour is see-through", async () => {
    const app = await launchApp({ isReduceTransparencyEnabled: true });
    const colors = { "--color-background": "paper", "--color-own": "sheet/0.5" };
    app.setCSSVariables({ light: colors, dark: colors });
    await app.renderInApp(<>{listScreen(app, undefined, "bg-own")}</>);

    expect(solidOf(app)).toBe("sheet");
  });
});
