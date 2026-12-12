import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vite-plus/test";

import { useIsAx } from "#src/index.ts";
import { setFontScale } from "#test/react-native.tsx";

afterEach(() => {
  setFontScale(1);
});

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
