import { defineRule } from "@oxlint/plugins";
import type { Rule } from "@oxlint/plugins";

import { isStaticMember, staticMemberName } from "#src/shared/syntax.ts";

export const noDynamicProcessEnvRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow reading `process.env` through a computed key; Expo inlines only the keys written out in source.",
    },
    messages: {
      dynamicEnvVar:
        "Expo inlines `process.env.EXPO_PUBLIC_*` at build time only where the key is written out. A computed key is never inlined, so it reads `undefined` in a release build while it works in development. Spell the key out. A file that runs in Node at build time, such as `app.config.ts`, turns this rule off through `overrides`.",
      envDestructuring:
        "Destructuring `process.env` defeats Expo's build-time inlining the same way a computed key does: nothing is inlined into the object, so each name reads `undefined` in a release build. Read each key as `process.env.EXPO_PUBLIC_…`.",
    },
  },
  createOnce(context) {
    return {
      MemberExpression(node) {
        if (!isStaticMember(node, "process", "env")) {
          return;
        }

        const { parent } = node;
        if (
          parent.type === "MemberExpression" &&
          parent.object === node &&
          staticMemberName(parent) === null
        ) {
          context.report({ node: parent, messageId: "dynamicEnvVar" });
        } else if (
          parent.type === "VariableDeclarator" &&
          parent.init === node &&
          parent.id.type === "ObjectPattern"
        ) {
          context.report({ node: parent, messageId: "envDestructuring" });
        }
      },
    };
  },
});
