import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { reachedClassNameAttribute } from "#src/shared/class-name.ts";
import { isStringLiteral } from "#src/shared/syntax.ts";

function isStringish(node: ESTree.Node): boolean {
  return node.type === "TemplateLiteral" || isStringLiteral(node);
}

export const noDynamicClassNameRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a class name assembled at runtime; Tailwind scans source at build time, so the assembled utility is never generated.",
    },
    messages: {
      dynamicClassName:
        "Tailwind scans source at build time, so a class assembled at runtime is never generated, and nothing type-checks a class name: this renders as nothing while every check stays green. Select whole literals instead, such as a record keyed by the variant.",
    },
  },
  createOnce(context) {
    function check(node: ESTree.Node) {
      if (reachedClassNameAttribute(node, context.sourceCode) !== null) {
        context.report({ node, messageId: "dynamicClassName" });
      }
    }

    return {
      // An expression-free template is a literal one backtick apart.
      TemplateLiteral(node) {
        if (node.expressions.length > 0) {
          check(node);
        }
      },
      BinaryExpression(node) {
        if (node.operator === "+" && (isStringish(node.left) || isStringish(node.right))) {
          check(node);
        }
      },
    };
  },
});
