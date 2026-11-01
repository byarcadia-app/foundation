import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vite-plus/test";

import { COLOR_SCHEMES } from "#src/index.ts";
import { launchApp } from "#test/app.ts";
import { reportSystemScheme, setSystemScheme } from "#test/uniwind.ts";

describe("applyStoredColorScheme", () => {
  it("paints the stored choice over the system appearance", () => {
    const { applyStoredColorScheme, useColorScheme } = launchApp({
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
    const { applyStoredColorScheme, useColorScheme } = launchApp({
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
    const { applyStoredColorScheme, useColorScheme } = launchApp({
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
    const { applyStoredColorScheme, useColorScheme } = launchApp({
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
    const { applyStoredColorScheme, setColorScheme, useColorScheme, readStored } = launchApp({
      stored: "system",
      systemScheme: "light",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    act(() => {
      setColorScheme("dark");
    });

    expect(readStored()).toBe("dark");
    expect(result.current).toMatchObject({
      colorScheme: "dark",
      selectedScheme: "dark",
      isDark: true,
    });
  });

  it("reaches a picker through the hook, the same function on every render", () => {
    const { applyStoredColorScheme, setColorScheme, useColorScheme, readStored } = launchApp();
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());
    const onFirstRender = result.current.setColorScheme;

    act(() => {
      result.current.setColorScheme("light");
    });

    expect(readStored()).toBe("light");
    expect(result.current.selectedScheme).toBe("light");
    expect(result.current.setColorScheme).toBe(onFirstRender);
    expect(result.current.setColorScheme).toBe(setColorScheme);
  });

  it("hands the scheme back to the system when the choice is system again", () => {
    const { applyStoredColorScheme, setColorScheme, useColorScheme, readStored } = launchApp({
      stored: "dark",
      systemScheme: "light",
    });
    applyStoredColorScheme();
    const { result } = renderHook(() => useColorScheme());

    act(() => {
      setColorScheme("system");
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
