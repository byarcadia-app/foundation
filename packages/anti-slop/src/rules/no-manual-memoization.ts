import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule, SourceCode } from "@oxlint/plugins";

import { staticMemberName } from "#src/shared/syntax.ts";

const MEMO_HOOKS: ReadonlySet<string> = new Set(["useMemo", "useCallback"]);

// Bare and through a namespace: `React.useMemo` and `React["useMemo"]` are the same call.
function memoHookName(callee: ESTree.Node): string | null {
  let name: string | null = null;
  if (callee.type === "Identifier") {
    name = callee.name;
  } else if (callee.type === "MemberExpression") {
    name = staticMemberName(callee);
  }

  return name !== null && MEMO_HOOKS.has(name) ? name : null;
}

function isFocusEffectArgument(node: ESTree.Node): boolean {
  const { parent } = node;
  if (parent?.type !== "CallExpression" || parent.callee.type !== "Identifier") {
    return false;
  }

  return parent.callee.name === "useFocusEffect" && parent.arguments.some((arg) => arg === node);
}

// There a stable identity is correctness, not premature memoization, and
// `no-inline-focus-effect-callback` asks for it: nested directly, or handed over by name.
function feedsFocusEffect(node: ESTree.CallExpression, sourceCode: SourceCode): boolean {
  if (isFocusEffectArgument(node)) {
    return true;
  }

  const { parent } = node;
  if (parent.type !== "VariableDeclarator") {
    return false;
  }

  return sourceCode
    .getDeclaredVariables(parent)
    .some((variable) =>
      variable.references.some((reference) => isFocusEffectArgument(reference.identifier)),
    );
}

export const noManualMemoizationRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `useMemo` and `useCallback` in an app that runs the React Compiler, which memoizes on its own.",
    },
    messages: {
      manualMemoization:
        "The React Compiler already memoizes this component, so `{{hook}}` memoizes twice and adds a dependency array that can go stale. Delete it. What the compiler does not do is hoist an allocation out of render: move that to module scope by hand. A `useCallback` that feeds `useFocusEffect` is exempt.",
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const hook = memoHookName(node.callee);
        if (hook === null) {
          return;
        }

        if (hook === "useCallback" && feedsFocusEffect(node, context.sourceCode)) {
          return;
        }

        context.report({ node, messageId: "manualMemoization", data: { hook } });
      },
    };
  },
});
