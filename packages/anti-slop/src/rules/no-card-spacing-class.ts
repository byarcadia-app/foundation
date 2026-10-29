import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { reachedClassNameAttribute, staticClassText, utilityOf } from "#src/shared/class-name.ts";
import { ModuleImports } from "#src/shared/module-imports.ts";

// Everything HeroUI's card surface hard-sets: padding, border radius, overflow and border curve.
const SPACING = /^(p|px|py|pt|pb|pl|pr|ps|pe)-/;
const RADIUS = /^rounded(-|$)/;
const OVERRIDDEN: ReadonlySet<string> = new Set([
  "overflow-visible",
  "overflow-hidden",
  "border-circular",
]);

function losesToSurface(token: string): boolean {
  const utility = utilityOf(token);

  return SPACING.test(utility) || RADIUS.test(utility) || OVERRIDDEN.has(utility);
}

function elementName(attribute: ESTree.JSXAttribute): string | null {
  const element = attribute.parent;
  if (element.type !== "JSXOpeningElement") {
    return null;
  }

  return element.name.type === "JSXIdentifier" ? element.name.name : null;
}

export const noCardSpacingClassRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow padding, radius, overflow and border-curve utilities in the className of HeroUI's `Card`, whose surface style overrides them.",
    },
    messages: {
      cardSpacingClass:
        "`{{utility}}` on HeroUI's `Card` is silently discarded. The card's surface hard-sets padding, border radius, overflow and border curve through a `StyleSheet`, and class styles are applied before the `style` prop, so the card keeps its defaults and nothing reports the loss. Pass the value through the `style` prop instead.",
    },
  },
  createOnce(context) {
    const heroui = new ModuleImports("heroui-native");

    function check(node: ESTree.Node) {
      const text = staticClassText(node);
      const attribute = text === null ? null : reachedClassNameAttribute(node, context.sourceCode);
      const element = attribute === null ? null : elementName(attribute);
      if (text === null || element === null || heroui.importedAs(element) !== "Card") {
        return;
      }

      const utility = text.split(/\s+/).find((token) => token !== "" && losesToSurface(token));
      if (utility !== undefined) {
        context.report({ node, messageId: "cardSpacingClass", data: { utility } });
      }
    }

    return {
      before() {
        heroui.reset();
      },
      ImportDeclaration(node) {
        heroui.record(node);
      },
      Literal: check,
      TemplateLiteral: check,
    };
  },
});
