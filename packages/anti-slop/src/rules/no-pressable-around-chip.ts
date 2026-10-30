import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { ModuleImports } from "#src/shared/module-imports.ts";

// React Native's touch responders. Only a direct wrap counts: a pressable card holding a chip
// somewhere below is a legitimate shape.
const TOUCHABLES: ReadonlySet<string> = new Set([
  "Pressable",
  "TouchableHighlight",
  "TouchableNativeFeedback",
  "TouchableOpacity",
  "TouchableWithoutFeedback",
]);

function elementName(node: ESTree.JSXElement): string | null {
  const { name } = node.openingElement;

  return name.type === "JSXIdentifier" ? name.name : null;
}

export const noPressableAroundChipRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a touchable wrapped around HeroUI's `Chip`, which renders its own `Pressable` and takes the touch.",
    },
    messages: {
      pressableAroundChip:
        "HeroUI's `Chip` renders its own `Pressable`, which takes the touch before this wrapper sees it: the wrapper's `onPress` never fires, and the chip looks right while it does nothing. Put `onPress` on the `Chip` itself.",
    },
  },
  createOnce(context) {
    const heroui = new ModuleImports("heroui-native");

    function isChip(node: ESTree.JSXChild): boolean {
      const name = node.type === "JSXElement" ? elementName(node) : null;

      return name !== null && heroui.importedAs(name) === "Chip";
    }

    return {
      before() {
        heroui.reset();
      },
      ImportDeclaration(node) {
        heroui.record(node);
      },
      JSXElement(node) {
        const name = elementName(node);
        if (name !== null && TOUCHABLES.has(name) && node.children.some(isChip)) {
          context.report({ node, messageId: "pressableAroundChip" });
        }
      },
    };
  },
});
