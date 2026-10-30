import { defineRule } from "@oxlint/plugins";
import type { Rule } from "@oxlint/plugins";

import { ModuleImports } from "#src/shared/module-imports.ts";
import { constantInit, resolveVariable } from "#src/shared/scope.ts";
import { staticMemberName } from "#src/shared/syntax.ts";

export const noSharedValuePropertyAccessRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `.value` on a shared value; Reanimated 4 under the React Compiler reads with `get()` and writes with `set()`.",
    },
    messages: {
      sharedValuePropertyAccess:
        "`{{name}}.value` is the pre-Reanimated-4 API and is off-standard with the React Compiler on. Read with `{{name}}.get()` and write with `{{name}}.set(…)`. Animation code from elsewhere writes `.value` throughout; translate it rather than copy it.",
    },
  },
  createOnce(context) {
    const reanimated = new ModuleImports("react-native-reanimated");

    return {
      before() {
        reanimated.reset();
      },
      ImportDeclaration(node) {
        reanimated.record(node);
      },
      MemberExpression(node) {
        const { object } = node;
        if (object.type !== "Identifier" || staticMemberName(node) !== "value") {
          return;
        }

        // Only a shared value declared in this file is visible; one from a prop or import is not.
        const variable = resolveVariable(context.sourceCode, object);
        const init = variable === null ? null : constantInit(variable);
        if (
          init?.type === "CallExpression" &&
          reanimated.referencedName(init.callee) === "useSharedValue"
        ) {
          context.report({
            node,
            messageId: "sharedValuePropertyAccess",
            data: { name: object.name },
          });
        }
      },
    };
  },
});
