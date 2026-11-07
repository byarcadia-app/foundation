import * as accessibility from "@byarcadia-app/accessibility";
import * as colorScheme from "@byarcadia-app/color-scheme";
import * as haptics from "@byarcadia-app/haptics";
import { describe, expect, expectTypeOf, test } from "vite-plus/test";

import * as ui from "#src/index.ts";
import type { GlassEffectModule, SymbolsModule, UiRouter } from "#src/index.ts";
import type {
  ExpoGlassEffect,
  ExpoRouter,
  ExpoSymbols,
  TypedExpoRouter,
} from "#test/expo-modules.ts";

describe("the re-exported Packages", () => {
  test("an import of ui reaches createHaptics, createColorScheme and useReduceTransparency", () => {
    expect(ui.createHaptics).toBe(haptics.createHaptics);
    expect(ui.createColorScheme).toBe(colorScheme.createColorScheme);
    expect(ui.useReduceTransparency).toBe(accessibility.useReduceTransparency);
  });

  test("ui exports every export of accessibility, color-scheme and haptics as it is", () => {
    expect({ ...ui }).toMatchObject({ ...accessibility, ...colorScheme, ...haptics });
  });
});

describe("the app's modules UiProvider takes", () => {
  test("expo-glass-effect's module fits", () => {
    expectTypeOf<ExpoGlassEffect>().toExtend<GlassEffectModule>();
  });

  test("expo-symbols' module fits, though it types a symbol's name as its SF Symbol union", () => {
    expectTypeOf<ExpoSymbols>().toExtend<SymbolsModule>();
  });

  test("expo-router's router fits, with typed routes or without", () => {
    expectTypeOf<ExpoRouter>().toExtend<UiRouter>();
    expectTypeOf<TypedExpoRouter>().toExtend<UiRouter>();
  });
});
