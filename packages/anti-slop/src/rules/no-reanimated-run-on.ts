import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { ModuleImports } from "#src/shared/module-imports.ts";

// Reanimated 4 still exports both; the scheduling pair moved to react-native-worklets.
const REPLACEMENTS: ReadonlyMap<string, string> = new Map([
  ["runOnJS", "scheduleOnRN"],
  ["runOnUI", "scheduleOnUI"],
]);

export const noReanimatedRunOnRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow Reanimated's `runOnJS` and `runOnUI`; worklet scheduling is `scheduleOnRN` and `scheduleOnUI` from react-native-worklets.",
    },
    messages: {
      reanimatedRunOn:
        "`{{imported}}` is Reanimated's superseded scheduling API. Use `{{replacement}}` from `react-native-worklets` instead. Guides and agent skills still teach `{{imported}}`, which is why this is a rule and not a sentence in a doc.",
    },
  },
  createOnce(context) {
    const reanimated = new ModuleImports("react-native-reanimated");

    function report(node: ESTree.Node, imported: string | null) {
      const replacement = imported === null ? undefined : REPLACEMENTS.get(imported);
      if (imported !== null && replacement !== undefined) {
        context.report({ node, messageId: "reanimatedRunOn", data: { imported, replacement } });
      }
    }

    return {
      before() {
        reanimated.reset();
      },
      ImportDeclaration(node) {
        for (const { specifier, imported } of reanimated.record(node)) {
          report(specifier, imported);
        }
      },
      MemberExpression(node) {
        report(node, reanimated.namespaceMember(node));
      },
    };
  },
});
