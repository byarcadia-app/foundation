import { defineRule } from "@oxlint/plugins";
import type { Rule } from "@oxlint/plugins";

import { isInlineFunction } from "#src/shared/syntax.ts";

export const noInlineFocusEffectCallbackRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow an inline callback passed to expo-router's `useFocusEffect`, whose dependencies include the callback itself.",
    },
    messages: {
      inlineFocusEffectCallback:
        "`useFocusEffect` re-runs whenever its callback changes identity, so an inline callback runs cleanup and effect on every render: a focus effect in name only. Wrap it in `useCallback` with explicit dependencies, or use a `focus` and `blur` listener pair on `useNavigation()` when the effect must not re-run.",
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        const [effect] = node.arguments;
        if (callee.type !== "Identifier" || callee.name !== "useFocusEffect") {
          return;
        }

        if (effect !== undefined && isInlineFunction(effect)) {
          context.report({ node: effect, messageId: "inlineFocusEffectCallback" });
        }
      },
    };
  },
});
