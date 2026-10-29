import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule, SourceCode } from "@oxlint/plugins";

import { staticClassText, utilityOf } from "#src/shared/class-name.ts";
import { constantInit, resolveVariable } from "#src/shared/scope.ts";
import { isStringLiteral, staticPropertyKey } from "#src/shared/syntax.ts";

type Edge = "top" | "right" | "bottom" | "left";

const ALL: readonly Edge[] = ["top", "right", "bottom", "left"];
const HORIZONTAL: readonly Edge[] = ["left", "right"];
const VERTICAL: readonly Edge[] = ["top", "bottom"];

// Start and end read as left and right, which holds for left-to-right layouts only.
const UTILITY_EDGES: ReadonlyMap<string, readonly Edge[]> = new Map([
  ["p", ALL],
  ["px", HORIZONTAL],
  ["py", VERTICAL],
  ["pt", ["top"]],
  ["pr", ["right"]],
  ["pb", ["bottom"]],
  ["pl", ["left"]],
  ["ps", ["left"]],
  ["pe", ["right"]],
]);

// A `Map`, so a style key such as `constructor` never reads the prototype.
const STYLE_EDGES: ReadonlyMap<string, readonly Edge[]> = new Map([
  ["padding", ALL],
  ["paddingHorizontal", HORIZONTAL],
  ["paddingVertical", VERTICAL],
  ["paddingInline", HORIZONTAL],
  ["paddingBlock", VERTICAL],
  ["paddingTop", ["top"]],
  ["paddingBlockStart", ["top"]],
  ["paddingRight", ["right"]],
  ["paddingEnd", ["right"]],
  ["paddingInlineEnd", ["right"]],
  ["paddingBottom", ["bottom"]],
  ["paddingBlockEnd", ["bottom"]],
  ["paddingLeft", ["left"]],
  ["paddingStart", ["left"]],
  ["paddingInlineStart", ["left"]],
]);

const PADDING_UTILITY = /^!?(p|px|py|pt|pr|pb|pl|ps|pe)-./;

function utilityEdges(token: string): readonly Edge[] {
  const prefix = PADDING_UTILITY.exec(utilityOf(token))?.[1];

  return prefix === undefined ? [] : (UTILITY_EDGES.get(prefix) ?? []);
}

// Far past any real chain of bindings: it only stops a `const` that names itself.
const MAX_DEPTH = 16;

function unwrap(node: ESTree.Node): ESTree.Node {
  let current = node;
  while (
    current.type === "TSSatisfiesExpression" ||
    current.type === "TSAsExpression" ||
    current.type === "TSNonNullExpression" ||
    current.type === "ParenthesizedExpression" ||
    current.type === "ChainExpression"
  ) {
    current = current.expression;
  }

  return current;
}

function memberKey(node: ESTree.MemberExpression): string | null {
  if (!node.computed) {
    return node.property.type === "Identifier" ? node.property.name : null;
  }

  return isStringLiteral(node.property) ? node.property.value : null;
}

// Every expression a node may evaluate to: through `const` bindings, both branches of `?:`, `&&`,
// `||` and `??`, and a record read by its key, or by any key when the key is not fixed.
function candidates(sourceCode: SourceCode, node: ESTree.Node, depth: number): ESTree.Node[] {
  const current = unwrap(node);
  const next = depth + 1;
  if (depth > MAX_DEPTH) {
    return [];
  }

  if (current.type === "ConditionalExpression") {
    return [
      ...candidates(sourceCode, current.consequent, next),
      ...candidates(sourceCode, current.alternate, next),
    ];
  }

  if (current.type === "LogicalExpression") {
    return [
      ...candidates(sourceCode, current.left, next),
      ...candidates(sourceCode, current.right, next),
    ];
  }

  if (current.type === "Identifier") {
    const variable = resolveVariable(sourceCode, current);
    const init = variable === null ? null : constantInit(variable);

    return init === null ? [] : candidates(sourceCode, init, next);
  }

  if (current.type === "MemberExpression") {
    const key = memberKey(current);

    return candidates(sourceCode, current.object, next).flatMap((record) =>
      record.type !== "ObjectExpression"
        ? []
        : record.properties.flatMap((property) =>
            property.type === "Property" && (key === null || staticPropertyKey(property) === key)
              ? candidates(sourceCode, property.value, next)
              : [],
          ),
    );
  }

  return [current];
}

// The class tokens a value carries, `cn()` arguments included.
function classTokens(sourceCode: SourceCode, node: ESTree.Node, depth: number): string[] {
  return candidates(sourceCode, node, depth).flatMap((value) => {
    if (
      value.type === "CallExpression" &&
      value.callee.type === "Identifier" &&
      value.callee.name === "cn"
    ) {
      return value.arguments.flatMap((argument) =>
        argument.type === "SpreadElement" ? [] : classTokens(sourceCode, argument, depth + 1),
      );
    }

    const text = staticClassText(value);

    return text === null ? [] : text.split(/\s+/).filter((token) => token !== "");
  });
}

// The style keys a value sets, through arrays and spreads.
function styleKeys(sourceCode: SourceCode, node: ESTree.Node, depth: number): string[] {
  return candidates(sourceCode, node, depth).flatMap((value) => {
    if (value.type === "ArrayExpression") {
      return value.elements.flatMap((element) =>
        element === null || element.type === "SpreadElement"
          ? []
          : styleKeys(sourceCode, element, depth + 1),
      );
    }

    if (value.type !== "ObjectExpression") {
      return [];
    }

    return value.properties.flatMap((property) => {
      if (property.type === "SpreadElement") {
        return styleKeys(sourceCode, property.argument, depth + 1);
      }

      const key = staticPropertyKey(property);

      return key === null ? [] : [key];
    });
  });
}

function attributeValue(attribute: ESTree.JSXAttribute): ESTree.Node | null {
  const { value } = attribute;
  if (value?.type !== "JSXExpressionContainer") {
    return value;
  }

  return value.expression.type === "JSXEmptyExpression" ? null : value.expression;
}

// The style prop that styles the same view as a class prop: `{x}ClassName` pairs with `{x}Style`.
function styleNameFor(className: string): string | null {
  if (className === "className") {
    return "style";
  }

  return className.endsWith("ClassName") ? `${className.slice(0, -"ClassName".length)}Style` : null;
}

export const noPaddingInClassAndStyleRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a padding utility and a `style` padding on the same edge of one view; one of the two is silently lost.",
    },
    messages: {
      paddingInClassAndStyle:
        "`{{utility}}` in the class and `{{key}}` in the style set the same padding edge of this view. Uniwind lays the class under `style` property by property, so one of the two is silently lost. Give the edge to one of them only.",
    },
  },
  createOnce(context) {
    return {
      JSXOpeningElement(node) {
        const attributes = new Map<string, ESTree.JSXAttribute>();
        for (const attribute of node.attributes) {
          if (attribute.type === "JSXAttribute" && attribute.name.type === "JSXIdentifier") {
            attributes.set(attribute.name.name, attribute);
          }
        }

        for (const [name, classAttribute] of attributes) {
          const styleName = styleNameFor(name);
          const style = styleName === null ? undefined : attributes.get(styleName);
          const classValue = attributeValue(classAttribute);
          const styleValue = style === undefined ? null : attributeValue(style);
          if (style === undefined || classValue === null || styleValue === null) {
            continue;
          }

          const keys = styleKeys(context.sourceCode, styleValue, 0);
          for (const utility of classTokens(context.sourceCode, classValue, 0)) {
            const edges = utilityEdges(utility);
            const key = keys.find((candidate) =>
              (STYLE_EDGES.get(candidate) ?? []).some((edge) => edges.includes(edge)),
            );
            if (key !== undefined) {
              context.report({
                node: style,
                messageId: "paddingInClassAndStyle",
                data: { utility, key },
              });
              return;
            }
          }
        }
      },
    };
  },
});
