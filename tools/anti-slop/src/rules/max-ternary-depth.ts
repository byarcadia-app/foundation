import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

// After HumanLayer's rule of the same name (humanlayer/humanlayer, tools/oxlint/anti-slop): MIT,
// © 2026 Dillon Mulroy, the notice `upstream/LICENSE` ships with the plugin.

const maxDepth = 2;

// Syntax that wraps an expression without branching: a chain runs on through it.
type Wrapper =
  | ESTree.ParenthesizedExpression
  | ESTree.TSAsExpression
  | ESTree.TSSatisfiesExpression
  | ESTree.TSTypeAssertion
  | ESTree.TSNonNullExpression;

function isWrapper(node: ESTree.Node): node is Wrapper {
  return (
    node.type === "ParenthesizedExpression" ||
    node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "TSTypeAssertion" ||
    node.type === "TSNonNullExpression"
  );
}

// The ternaries a chain stacks: its own level plus the deepest one inside its three operands.
function depthOf(node: ESTree.Node): number {
  let inner = node;
  while (isWrapper(inner)) {
    inner = inner.expression;
  }
  if (inner.type !== "ConditionalExpression") {
    return 0;
  }

  return 1 + Math.max(depthOf(inner.test), depthOf(inner.consequent), depthOf(inner.alternate));
}

function isInChain(node: ESTree.ConditionalExpression): boolean {
  let { parent } = node;
  while (isWrapper(parent)) {
    ({ parent } = parent);
  }

  return parent.type === "ConditionalExpression";
}

export const maxTernaryDepthRule: Rule = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow a ternary nested more than two levels deep.",
    },
    messages: {
      tooDeep:
        "This ternary nests {{depth}} levels deep; two is the most. Past two levels a reader can no longer see which condition leads to which value. Name the decision instead: a lookup object, a `switch`, or a function that returns early.",
    },
  },
  createOnce(context) {
    return {
      ConditionalExpression(node) {
        // A chain is reported once, at its outermost ternary.
        if (isInChain(node)) {
          return;
        }

        const depth = depthOf(node);
        if (depth > maxDepth) {
          context.report({ node, messageId: "tooDeep", data: { depth: String(depth) } });
        }
      },
    };
  },
});
