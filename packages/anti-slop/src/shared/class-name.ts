import type { ESTree, SourceCode } from "@oxlint/plugins";

import { isStringLiteral } from "./syntax.ts";

// Class text fixed at parse time. An expression-free template is the same class as a string.
export function staticClassText(node: ESTree.Node): string | null {
  if (isStringLiteral(node)) {
    return node.value;
  }

  if (node.type !== "TemplateLiteral" || node.expressions.length > 0) {
    return null;
  }

  return node.quasis[0]?.value.cooked ?? null;
}

// The utility a token sets, without its variants: `pt-6` for `dark:pt-6`.
export function utilityOf(token: string): string {
  return token.slice(token.lastIndexOf(":") + 1);
}

function isClassNameAttribute(node: ESTree.JSXAttribute): boolean {
  const { name } = node;

  return (
    name.type === "JSXIdentifier" && (name.name === "className" || name.name.endsWith("ClassName"))
  );
}

// The `className` or `*ClassName` attribute a node is written in. The walk stops at the first
// attribute it meets, so text in a child of a classed element never counts as that element's class.
function enclosingClassNameAttribute(node: ESTree.Node): ESTree.JSXAttribute | null {
  for (let current: ESTree.Node | null = node; current !== null; current = current.parent) {
    if (current.type === "JSXAttribute") {
      return isClassNameAttribute(current) ? current : null;
    }
  }

  return null;
}

// The class attribute a value reaches: written into it, or bound by `const` to a name used in it.
// A value held in an object member stays out of reach, which keeps records of whole literals legal.
export function reachedClassNameAttribute(
  node: ESTree.Node,
  sourceCode: SourceCode,
): ESTree.JSXAttribute | null {
  const direct = enclosingClassNameAttribute(node);
  const { parent } = node;
  if (direct !== null || parent?.type !== "VariableDeclarator" || parent.init !== node) {
    return direct;
  }

  if (parent.parent.type !== "VariableDeclaration" || parent.parent.kind !== "const") {
    return null;
  }

  for (const variable of sourceCode.getDeclaredVariables(parent)) {
    for (const reference of variable.references) {
      const attribute = enclosingClassNameAttribute(reference.identifier);
      if (attribute !== null) {
        return attribute;
      }
    }
  }

  return null;
}
