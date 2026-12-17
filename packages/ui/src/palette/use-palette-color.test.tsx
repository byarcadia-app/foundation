import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import type { PaletteToken } from "#src/index.ts";
import { launchApp } from "#test/session.tsx";

const TOKENS: readonly PaletteToken[] = ["--color-accent", "--color-missing", "--radius"];

describe("usePaletteColor", () => {
  test("reads the token in the painted theme, and follows a change to dark", async () => {
    const app = await launchApp();
    app.setCSSVariables({
      light: { "--color-accent": "accent-in-light" },
      dark: { "--color-accent": "accent-in-dark" },
    });

    const { result } = renderHook(() => app.ui.usePaletteColor("--color-accent"));
    expect(result.current).toBe("accent-in-light");

    act(() => {
      app.paintTheme("dark");
    });
    expect(result.current).toBe("accent-in-dark");
  });

  test("is undefined for a token the theme does not set", async () => {
    const app = await launchApp();

    const { result } = renderHook(() => app.ui.usePaletteColor("--color-accent"));

    expect(result.current).toBeUndefined();
  });
});

describe("usePaletteColors", () => {
  test("reads each token in order, and paints nothing for a missing or a non-colour one", async () => {
    const app = await launchApp();
    app.setCSSVariables({
      light: { "--color-accent": "accent-in-light", "--radius": 16 },
      dark: {},
    });

    const { result } = renderHook(() => app.ui.usePaletteColors(TOKENS));

    expect(result.current).toEqual(["accent-in-light", undefined, undefined]);
  });
});
