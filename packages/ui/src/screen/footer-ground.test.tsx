import { act, screen } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import type { ScreenPadding } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

type App = Awaited<ReturnType<typeof launchApp>>;

const COLORS = {
  light: { "--color-background": "paper", "--color-overlay": "sheet", "--color-card": "card" },
  dark: { "--color-background": "ink", "--color-overlay": "sheet-dark", "--color-card": "slate" },
};

const fadeInto = (color: string): string => `linear-gradient(to bottom, ${color}/0, ${color})`;

/** A screen with a footer, over a theme whose colours are `colors`. */
async function renderFooted(
  padding: ScreenPadding,
  { className, colors = COLORS }: { className?: string; colors?: typeof COLORS } = {},
): Promise<App> {
  const app = await launchApp();
  app.setCSSVariables(colors);
  await app.renderInApp(
    <app.ui.ScreenLayout
      padding={padding}
      {...(className === undefined ? {} : { className })}
      footer={<span data-testid="footer" />}>
      <span />
    </app.ui.ScreenLayout>,
  );
  return app;
}

/** What the fade over the footer, and the layer under a lifted one, draw: a colour or classes. */
function groundsOf(app: App) {
  const [scrollFade, layer] = screen.getByTestId("footer").parentElement?.children ?? [];
  const [layerFade, solid] = layer?.children ?? [];
  const fade = scrollFade?.children[0];
  if (fade === undefined || layerFade === undefined || solid === undefined) {
    throw new Error("no ground under the footer");
  }
  return {
    fades: [fade, layerFade].map((node) => app.styleOf(node).experimental_backgroundImage),
    // Spread, so a full screen's test sees an undefined colour, which would hide the class.
    ...app.styleOf(solid),
    classes: [fade, layerFade, solid].map((node) => node.className),
  };
}

describe("the ground of a sheet's footer", () => {
  test("is the overlay, which useBarOptions paints a sheet in, and follows the theme", async () => {
    const app = await renderFooted("sheet");

    expect(groundsOf(app)).toMatchObject({
      fades: [fadeInto("sheet"), fadeInto("sheet")],
      backgroundColor: "sheet",
    });

    act(() => {
      app.paintTheme("dark");
    });

    expect(groundsOf(app)).toMatchObject({
      fades: [fadeInto("sheet-dark"), fadeInto("sheet-dark")],
      backgroundColor: "sheet-dark",
    });
  });

  test("draws nothing of the background of the screens outside the sheet", async () => {
    const app = await renderFooted("sheet");

    expect(groundsOf(app).classes.join(" ")).not.toContain("background");
  });

  test.each([
    ["bg-card", "card"],
    ["bg-background", "paper"],
  ])("is the colour the sheet's className gives it: %s", async (className, color) => {
    const app = await renderFooted("sheet", { className });

    expect(groundsOf(app)).toMatchObject({
      fades: [fadeInto(color), fadeInto(color)],
      backgroundColor: color,
    });
  });
});

describe("the ground of a full screen's footer", () => {
  test.each(["tabbed", "standalone", "pager", "step"] as const)(
    "is the theme's background on %s, whatever its className",
    async (padding) => {
      const app = await renderFooted(padding, { className: "bg-overlay" });
      const { fades, classes, ...solid } = groundsOf(app);

      expect(fades).toEqual([undefined, undefined]);
      expect(solid).not.toHaveProperty("backgroundColor");
      expect(classes).toEqual([
        expect.stringContaining("from-background/0 to-background"),
        expect.stringContaining("from-background/0 to-background"),
        "flex-1 bg-background",
      ]);
    },
  );
});
