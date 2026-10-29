import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { staticMemberName } from "#src/shared/syntax.ts";

function isTransactionCall(node: ESTree.CallExpression): boolean {
  return node.callee.type === "MemberExpression" && staticMemberName(node.callee) === "transaction";
}

// Only an inline callback is judged: whether a named one is `async` is a type question.
function isAsyncCallback(node: ESTree.Node): boolean {
  if (node.type !== "ArrowFunctionExpression" && node.type !== "FunctionExpression") {
    return false;
  }

  return node.async;
}

export const noAsyncTransactionCallbackRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow an async callback passed to `transaction()`; Drizzle on expo-sqlite is synchronous and commits before the callback's statements run.",
    },
    messages: {
      asyncTransactionCallback:
        "This transaction gives no atomicity. Drizzle on expo-sqlite is synchronous: `transaction()` runs begin, this callback and commit in one block, so an `async` callback returns at its first `await` and the commit lands before its statements run. Make the callback synchronous and call `.run()` on each statement inside it.",
    },
  },
  createOnce(context) {
    return {
      CallExpression(node) {
        const [callback] = node.arguments;
        if (callback !== undefined && isTransactionCall(node) && isAsyncCallback(callback)) {
          context.report({ node: callback, messageId: "asyncTransactionCallback" });
        }
      },
    };
  },
});
