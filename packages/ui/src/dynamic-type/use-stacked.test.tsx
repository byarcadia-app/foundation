import { act, renderHook } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { useStacked } from "#src/index.ts";
import type { TextLayoutEvent } from "#src/index.ts";

const layout = (height: number): TextLayoutEvent => ({ nativeEvent: { layout: { height } } });

describe("useStacked", () => {
  test("starts in the tight layout at a regular size", () => {
    const { result } = renderHook(() => useStacked(["Sunrise", "Sunset"], false));

    expect(result.current.isStacked).toBe(false);
  });

  test("stacks at the AX sizes whatever the values", () => {
    const { result } = renderHook(() => useStacked(["Sunrise", "Sunset"], true));

    expect(result.current.isStacked).toBe(true);
  });

  test("stacks once the group reports that a value wrapped", () => {
    const { result } = renderHook(() => useStacked(["Sunrise", "Sunset"], false));

    act(() => {
      result.current.onWrap();
    });

    expect(result.current.isStacked).toBe(true);
  });

  test("tries the tight layout again when the values change", () => {
    const { result, rerender } = renderHook(({ values }) => useStacked(values, false), {
      initialProps: { values: ["Sunrise", "Sunset"] },
    });
    act(() => {
      result.current.onWrap();
    });

    rerender({ values: ["Dawn", "Dusk"] });

    expect(result.current.isStacked).toBe(false);
  });

  test("keeps stacking while the same values are shown", () => {
    const { result, rerender } = renderHook(({ values }) => useStacked(values, false), {
      initialProps: { values: ["Sunrise", "Sunset"] },
    });
    act(() => {
      result.current.onWrap();
    });

    rerender({ values: ["Sunrise", "Sunset"] });

    expect(result.current.isStacked).toBe(true);
  });

  test("tries the tight layout again when the text height changes with the text size", () => {
    const { result } = renderHook(() => useStacked(["Sunrise", "Sunset"], false));
    act(() => {
      result.current.onTextLayout(layout(20));
    });
    act(() => {
      result.current.onWrap();
    });
    expect(result.current.isStacked).toBe(true);

    act(() => {
      result.current.onTextLayout(layout(24));
    });

    expect(result.current.isStacked).toBe(false);
  });
});
