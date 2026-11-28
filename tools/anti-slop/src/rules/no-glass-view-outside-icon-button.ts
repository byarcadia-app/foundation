import type { Rule } from "@oxlint/plugins";

import { defineBannedExportRule } from "#src/shared/banned-export.ts";

export const noGlassViewOutsideIconButtonRule: Rule = defineBannedExportRule({
  source: "expo-glass-effect",
  name: "GlassView",
  description:
    "Disallow expo-glass-effect's `GlassView` in an app; Liquid Glass comes from `ui`'s `IconButton`, `CapsuleButton` and `GlassChromeDisc`.",
  messageId: "glassViewOutsideIconButton",
  message:
    "Render `IconButton`, `CapsuleButton` or `GlassChromeDisc` from `@byarcadia-app/ui` instead of `GlassView`. `GlassView` crashes on render on iOS 26 betas that ship without the glass API (expo/expo#40911), and below iOS 26 it draws a transparent view. `ui` checks both gates and draws a fallback where glass cannot render. Hand `expo-glass-effect` to `UiProvider` whole: `import * as GlassEffect`.",
});
