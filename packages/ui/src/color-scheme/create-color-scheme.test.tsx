import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { COLOR_SCHEMES } from "#src/index.ts";
import { launchColorScheme } from "#test/app-color-scheme.ts";
import { reportSystemScheme, setSystemScheme } from "#test/uniwind.ts";

describe("applyStoredColorScheme", () => {
  it("paints the stored choice over the system appearance", () => {
    const { applyStoredColorScheme, useColorScheme } = launchColorScheme({
      stored: "dark",
      systemScheme: "light",
    });

    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    expect(result.current).toMatchObject({
      colorScheme: "dark",
      selectedScheme: "dark",
      isDark: true,
    });
  });
});

describe("useColorScheme", () => {
  it("follows the system appearance while the choice is system", () => {
    const { applyStoredColorScheme, useColorScheme } = launchColorScheme({
      stored: "system",
      systemScheme: "dark",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    expect(result.current).toMatchObject({
      colorScheme: "dark",
      selectedScheme: "system",
      isDark: true,
    });

    act(() => {
      setSystemScheme("light");
    });

    expect(result.current).toMatchObject({
      colorScheme: "light",
      selectedScheme: "system",
      isDark: false,
    });
  });

  it("holds a chosen scheme when the system appearance changes", () => {
    const { applyStoredColorScheme, useColorScheme } = launchColorScheme({
      stored: "light",
      systemScheme: "light",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    act(() => {
      setSystemScheme("dark");
    });

    expect(result.current).toMatchObject({
      colorScheme: "light",
      selectedScheme: "light",
      isDark: false,
    });
  });

  it("lets a picker tick the choice, not the scheme painted", () => {
    const { applyStoredColorScheme, useColorScheme } = launchColorScheme({
      stored: "system",
      systemScheme: "dark",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    const ticked = COLOR_SCHEMES.filter((scheme) => scheme === result.current.selectedScheme);

    expect(COLOR_SCHEMES).toEqual(["system", "light", "dark"]);
    expect(ticked).toEqual(["system"]);
  });
});

describe("setColorScheme", () => {
  it("stores the choice and paints it on every mounted screen", () => {
    const { applyStoredColorScheme, useColorScheme, readStored } = launchColorScheme({
      stored: "system",
      systemScheme: "light",
    });
    applyStoredColorScheme();
    const screen = renderHook(() => useColorScheme());
    const other = renderHook(() => useColorScheme());

    act(() => {
      screen.result.current.setColorScheme("dark");
    });

    expect(readStored()).toBe("dark");
    expect(screen.result.current).toMatchObject({
      colorScheme: "dark",
      selectedScheme: "dark",
      isDark: true,
    });
    expect(other.result.current).toMatchObject({ colorScheme: "dark", selectedScheme: "dark" });
  });

  it("is the same function on every render", () => {
    const { applyStoredColorScheme, useColorScheme } = launchColorScheme();
    applyStoredColorScheme();
    const { result, rerender } = renderHook(() => useColorScheme());
    const onFirstRender = result.current.setColorScheme;

    act(() => {
      result.current.setColorScheme("light");
    });
    rerender();

    expect(result.current.setColorScheme).toBe(onFirstRender);
  });

  it("hands the scheme back to the system when the choice is system again", () => {
    const { applyStoredColorScheme, useColorScheme, readStored } = launchColorScheme({
      stored: "dark",
      systemScheme: "light",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    act(() => {
      result.current.setColorScheme("system");
    });

    expect(readStored()).toBe("system");
    expect(result.current).toMatchObject({ colorScheme: "dark", selectedScheme: "system" });

    act(() => {
      reportSystemScheme();
    });

    expect(result.current).toMatchObject({
      colorScheme: "light",
      selectedScheme: "system",
      isDark: false,
    });
  });
});
