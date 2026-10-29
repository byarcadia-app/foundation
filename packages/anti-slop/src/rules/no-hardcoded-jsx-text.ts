import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { isStringLiteral } from "#src/shared/syntax.ts";

// A letter in any script: a digit, a separator or a spacer is not copy.
const CARRIES_WORDS = /\p{L}/u;

// Picking between two strings still writes both. Anything else, such as a call or a callback body,
// ends the climb, so `{items.map(() => "x")}` is not this element's copy.
const TRANSPARENT: ReadonlySet<string> = new Set(["ConditionalExpression", "LogicalExpression"]);

function isJsxChild(node: ESTree.Node): boolean {
  let current = node;
  while (current.parent !== null && TRANSPARENT.has(current.parent.type)) {
    current = current.parent;
  }

  const container = current.parent;
  if (container?.type !== "JSXExpressionContainer") {
    return false;
  }

  return container.parent.type === "JSXElement" || container.parent.type === "JSXFragment";
}

// The fixed words a node carries: a string, a template's literal parts, or the strings of a `+`.
function copyIn(node: ESTree.Node): string | null {
  if (isStringLiteral(node)) {
    return node.value;
  }

  if (node.type === "TemplateLiteral") {
    return node.quasis.map((quasi) => quasi.value.cooked ?? "").join(" ");
  }

  if (node.type === "BinaryExpression" && node.operator === "+") {
    return [copyIn(node.left), copyIn(node.right)].filter((part) => part !== null).join(" ");
  }

  return null;
}

export const noHardcodedJsxTextRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow user-facing text written straight into JSX; copy comes from `t()`.",
    },
    messages: {
      hardcodedJsxText:
        '"{{text}}" is copy written into the tree, so it cannot be translated and does not follow the app\'s language. Put it in the translation resources and read it with `t()`; interpolate with `t(key, { name })`, not a template. A developer-only surface that earns no keys takes an `oxlint-disable-next-line` with the reason beside it.',
    },
  },
  createOnce(context) {
    function report(node: ESTree.Node, raw: string) {
      const text = raw.replace(/\s+/g, " ").trim();
      if (CARRIES_WORDS.test(text)) {
        context.report({ node, messageId: "hardcodedJsxText", data: { text } });
      }
    }

    function check(node: ESTree.Node) {
      const raw = copyIn(node);
      if (raw !== null && isJsxChild(node)) {
        report(node, raw);
      }
    }

    return {
      JSXText(node) {
        report(node, node.value);
      },
      Literal: check,
      TemplateLiteral: check,
      BinaryExpression: check,
    };
  },
});
