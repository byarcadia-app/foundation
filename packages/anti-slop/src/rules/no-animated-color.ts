import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { ModuleImports } from "#src/shared/module-imports.ts";
import { staticPropertyKey } from "#src/shared/syntax.ts";

const COLOR_PROPERTIES: ReadonlySet<string> = new Set(["backgroundColor", "borderColor"]);

// Picking between two styles returns both: `active ? a : b` is how an animated color is written.
function objectsIn(node: ESTree.Node | null): ESTree.ObjectExpression[] {
  if (node?.type === "ObjectExpression") {
    return [node];
  }

  if (node?.type === "ConditionalExpression") {
    return [...objectsIn(node.consequent), ...objectsIn(node.alternate)];
  }

  return node?.type === "LogicalExpression"
    ? [...objectsIn(node.left), ...objectsIn(node.right)]
    : [];
}

// A block's returns, an `if`'s included. A nested function's returns are its own.
function returnsIn(statement: ESTree.Node | null): ESTree.ObjectExpression[] {
  if (statement?.type === "ReturnStatement") {
    return objectsIn(statement.argument);
  }

  if (statement?.type === "BlockStatement") {
    return statement.body.flatMap((inner) => returnsIn(inner));
  }

  if (statement?.type === "IfStatement") {
    return [...returnsIn(statement.consequent), ...returnsIn(statement.alternate)];
  }

  return [];
}

// Objects written inline only: a style built elsewhere is a cross-file question.
function returnedObjects(callback: ESTree.Node): ESTree.ObjectExpression[] {
  if (callback.type !== "ArrowFunctionExpression" && callback.type !== "FunctionExpression") {
    return [];
  }

  const { body } = callback;

  return body?.type === "BlockStatement" ? returnsIn(body) : objectsIn(body);
}

export const noAnimatedColorRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow animating a color: no `interpolateColor`, and no `backgroundColor` or `borderColor` returned from `useAnimatedStyle`.",
    },
    messages: {
      interpolateColor:
        "A color may not animate. `interpolateColor` walks through shades the palette does not define, so the halfway frame is a color no token names. Cross-fade two layers on `opacity` instead.",
      animatedColorProperty:
        "`{{property}}` inside `useAnimatedStyle` animates a color, and its in-between frames are shades no token defines. Render both colors as stacked layers and cross-fade their `opacity`.",
    },
  },
  createOnce(context) {
    const reanimated = new ModuleImports("react-native-reanimated");

    return {
      before() {
        reanimated.reset();
      },
      ImportDeclaration(node) {
        for (const { specifier, imported } of reanimated.record(node)) {
          if (imported === "interpolateColor") {
            context.report({ node: specifier, messageId: "interpolateColor" });
          }
        }
      },
      MemberExpression(node) {
        if (reanimated.namespaceMember(node) === "interpolateColor") {
          context.report({ node, messageId: "interpolateColor" });
        }
      },
      CallExpression(node) {
        const [callback] = node.arguments;
        if (reanimated.referencedName(node.callee) !== "useAnimatedStyle") {
          return;
        }

        for (const style of callback === undefined ? [] : returnedObjects(callback)) {
          for (const property of style.properties) {
            const key = staticPropertyKey(property);
            if (key !== null && COLOR_PROPERTIES.has(key)) {
              context.report({
                node: property,
                messageId: "animatedColorProperty",
                data: { property: key },
              });
            }
          }
        }
      },
    };
  },
});
