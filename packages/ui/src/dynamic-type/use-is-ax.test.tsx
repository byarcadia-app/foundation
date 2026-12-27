import { renderHook } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { useIsAx } from "#src/index.ts";
import { setFontScale } from "#test/react-native.tsx";
import { launchApp } from "#test/session.tsx";

describe("useIsAx", () => {
  test("is false at the default text size", () => {
    expect(renderHook(() => useIsAx()).result.current).toBe(false);
  });

  test("is false at xxxLarge, the largest size before the AX ones", () => {
    setFontScale(1.35);

    expect(renderHook(() => useIsAx()).result.current).toBe(false);
  });

  test("is true from a font scale of 1.5, the first AX size", () => {
    setFontScale(1.5);

    expect(renderHook(() => useIsAx()).result.current).toBe(true);
  });

  test("is true at the largest AX size", () => {
    setFontScale(3.12);

    expect(renderHook(() => useIsAx()).result.current).toBe(true);
  });
});

/** The second test reads what the first left behind, so the two run in this order. */
describe("a text size a test left behind", { shuffle: false }, () => {
  let launched: Awaited<ReturnType<typeof launchApp>>;

  test("is changed in the copy this file imports and in a launched one", async () => {
    launched = await launchApp();
    setFontScale(1.5);
    launched.setFontScale(1.5);

    expect(renderHook(() => useIsAx()).result.current).toBe(true);
    expect(renderHook(() => launched.ui.useIsAx()).result.current).toBe(true);
  });

  test("is the default again in both by the next test", () => {
    expect(renderHook(() => useIsAx()).result.current).toBe(false);
    expect(renderHook(() => launched.ui.useIsAx()).result.current).toBe(false);
  });
});
