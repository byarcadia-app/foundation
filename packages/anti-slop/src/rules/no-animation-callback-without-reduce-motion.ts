import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { ModuleImports } from "#src/shared/module-imports.ts";
import { staticPropertyKey } from "#src/shared/syntax.ts";

interface AnimationArguments {
  config: number;
  callback: number;
}

// Where each animation takes its config and its completion callback.
const ANIMATIONS: ReadonlyMap<string, AnimationArguments> = new Map([
  ["withTiming", { config: 1, callback: 2 }],
  ["withSpring", { config: 1, callback: 2 }],
  ["withDecay", { config: 0, callback: 1 }],
]);

// Only an inline object answers: `{ ...SHARED, reduceMotion }` states the choice at the call.
function statesReduceMotion(config: ESTree.Node | undefined): boolean {
  if (config?.type !== "ObjectExpression") {
    return false;
  }

  return config.properties.some((property) => staticPropertyKey(property) === "reduceMotion");
}

function isCallback(node: ESTree.Node | undefined): boolean {
  return node !== undefined && !(node.type === "Identifier" && node.name === "undefined");
}

export const noAnimationCallbackWithoutReduceMotionRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `reduceMotion` in the inline config of a Reanimated animation that takes a completion callback.",
    },
    messages: {
      missingReduceMotion:
        "`{{name}}` runs a callback but leaves `reduceMotion` to its default. Under iOS Reduce Motion, Reanimated ends the animation on its first frame and runs the callback at once, so a timer that gates logic turns into a tap. State it in the inline config: `ReduceMotion.Never` for a clock, `ReduceMotion.System` where landing at once is right.",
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
      CallExpression(node) {
        const name = reanimated.referencedName(node.callee);
        const positions = name === null ? undefined : ANIMATIONS.get(name);
        if (
          name === null ||
          positions === undefined ||
          !isCallback(node.arguments[positions.callback])
        ) {
          return;
        }

        if (!statesReduceMotion(node.arguments[positions.config])) {
          context.report({ node, messageId: "missingReduceMotion", data: { name } });
        }
      },
    };
  },
});
