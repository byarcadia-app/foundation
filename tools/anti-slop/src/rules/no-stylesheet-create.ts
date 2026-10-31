import { defineRule } from "@oxlint/plugins";
import type { Rule } from "@oxlint/plugins";

import { isStaticMember } from "#src/shared/syntax.ts";

export const noStyleSheetCreateRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `StyleSheet.create` in an app styled with Uniwind `className`; `StyleSheet.absoluteFill` and `hairlineWidth` stay legal.",
    },
    messages: {
      styleSheetCreate:
        "Styling is Uniwind `className` with semantic tokens. A `StyleSheet.create` block carries no token, variant or color scheme, and it hides the node's styling from anyone reading its class. Keep the `style` prop for what a class cannot express; `StyleSheet.absoluteFill` and `StyleSheet.hairlineWidth` stay legal.",
    },
  },
  createOnce(context) {
    return {
      MemberExpression(node) {
        if (isStaticMember(node, "StyleSheet", "create")) {
          context.report({ node, messageId: "styleSheetCreate" });
        }
      },
    };
  },
});
