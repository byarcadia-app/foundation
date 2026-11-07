import { RuleTester } from "oxlint/plugins-dev";

import { noGlassViewOutsideIconButtonRule } from "./no-glass-view-outside-icon-button.ts";

const errors = [{ messageId: "glassViewOutsideIconButton" }];

new RuleTester().run("no-glass-view-outside-icon-button", noGlassViewOutsideIconButtonRule, {
  valid: [
    {
      name: "the module handed whole to UiProvider",
      code: 'import * as GlassEffect from "expo-glass-effect";\n<UiProvider glassEffect={GlassEffect} />;',
    },
    {
      name: "the module required whole and handed to UiProvider",
      code: 'const GlassEffect = require("expo-glass-effect");\n<UiProvider glassEffect={GlassEffect} />;',
    },
    {
      name: "the availability check",
      code: 'import { isLiquidGlassAvailable } from "expo-glass-effect";',
    },
    {
      name: "a type import",
      code: 'import type { GlassView } from "expo-glass-effect";',
    },
    {
      name: "a type-only specifier",
      code: 'import { type GlassView } from "expo-glass-effect";',
    },
    {
      name: "a GlassView from another module",
      code: 'import { GlassView } from "heroui-native";',
    },
    {
      name: "a member of another namespace",
      code: 'import * as Hero from "heroui-native";\n<Hero.GlassView />;',
    },
    {
      name: "a type re-export",
      code: 'export type { GlassView } from "expo-glass-effect";',
    },
    {
      name: "the module re-exported whole under a name",
      code: 'export * as GlassEffect from "expo-glass-effect";',
    },
  ],
  invalid: [
    {
      name: "a named import",
      code: 'import { GlassView } from "expo-glass-effect";',
      errors,
    },
    {
      name: "a namespace member rendered",
      code: 'import * as GlassEffect from "expo-glass-effect";\n<GlassEffect.GlassView>{child}</GlassEffect.GlassView>;',
      errors,
    },
    {
      name: "a namespace member passed on",
      code: 'import * as GlassEffect from "expo-glass-effect";\nconst Glass = GlassEffect["GlassView"];',
      errors,
    },
    {
      name: "a require destructured",
      code: 'const { GlassView } = require("expo-glass-effect");',
      errors,
    },
    {
      name: "a require destructured under another name",
      code: 'const { GlassView: Glass } = require("expo-glass-effect");',
      errors,
    },
    {
      name: "a member read off a require",
      code: 'const Glass = require("expo-glass-effect").GlassView;',
      errors,
    },
    {
      name: "a member of a required module rendered",
      code: 'const GlassEffect = require("expo-glass-effect");\n<GlassEffect.GlassView />;',
      errors,
    },
    {
      name: "a require gathered into a rest element",
      code: 'const { isLiquidGlassAvailable, ...glass } = require("expo-glass-effect");',
      errors,
    },
    {
      name: "a namespace destructured by name beside a rest element, once",
      code: 'import * as GlassEffect from "expo-glass-effect";\nconst { GlassView, ...glass } = GlassEffect;',
      errors,
    },
    {
      name: "a dynamic import destructured",
      code: 'const { GlassView } = await import("expo-glass-effect");',
      errors,
    },
    {
      name: "a member of a namespace destructured",
      code: 'import * as GlassEffect from "expo-glass-effect";\nconst { GlassView } = GlassEffect;',
      errors,
    },
    {
      name: "a re-export",
      code: 'export { GlassView as Glass } from "expo-glass-effect";',
      errors,
    },
    {
      name: "a re-export of everything",
      code: 'export * from "expo-glass-effect";',
      errors,
    },
  ],
});
