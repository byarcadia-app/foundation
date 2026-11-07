import type { Rule } from "@oxlint/plugins";

import { defineBannedExportRule } from "#src/shared/banned-export.ts";

export const noHerouiButtonOutsideButtonRule: Rule = defineBannedExportRule({
  source: "heroui-native",
  name: "Button",
  description:
    "Disallow heroui-native's `Button` in an app; a filled button is `ui`'s `Button`, which plays a haptic.",
  messageId: "herouiButtonOutsideButton",
  message:
    "Import `Button` from `@byarcadia-app/ui` instead. It is HeroUI's own `Button`, its props untouched, with the light haptic every filled button plays on a press; HeroUI's stays silent while every other button taps. An icon-only button is `ui`'s `IconButton`, which plays its own.",
});
