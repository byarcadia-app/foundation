import { render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { launchApp } from "#test/session.tsx";

describe("IconSymbol", () => {
  test("throws an error that names it and UiProvider when rendered outside the provider", async () => {
    const { ui } = await launchApp();

    expect(() => render(<ui.IconSymbol name="checkmark" />)).toThrow(
      /IconSymbol is used outside UiProvider/,
    );
  });

  test("renders the provider's SymbolView tinted with the theme colour it is given", async () => {
    const app = await launchApp();

    await app.renderInApp(
      <app.ui.IconSymbol name="checkmark" size={18} weight="semibold" color="accent" />,
    );

    expect(app.symbols.rendered.at(-1)).toEqual({
      name: "checkmark",
      size: 18,
      weight: "semibold",
      tintColor: app.themeValue("accent"),
    });
  });

  test("defaults to 24 pt, the regular weight and the foreground colour", async () => {
    const app = await launchApp();

    await app.renderInApp(<app.ui.IconSymbol name="checkmark" />);

    expect(app.symbols.rendered.at(-1)).toEqual({
      name: "checkmark",
      size: 24,
      weight: "regular",
      tintColor: app.themeValue("foreground"),
    });
  });
});
