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

export function classTokensIn(text: string): string[] {
  return text.split(/\s+/).filter((token) => token !== "");
}

// The utility a token sets, without its variants or important modifier: `pt-6` for `dark:pt-6`,
// `!pt-6` and `pt-6!`.
export function utilityOf(token: string): string {
  return token.slice(token.lastIndexOf(":") + 1).replace(/^!|!$/g, "");
}

function isClassNameAttribute(node: ESTree.JSXAttribute): boolean {
  const { name } = node;

  return (
    name.type === "JSXIdentifier" && (name.name === "className" || name.name.endsWith("ClassName"))
  );
}

const PASSES_WHOLE: ReadonlySet<ESTree.Node["type"]> = new Set([
  "ArrayExpression",
  "ChainExpression",
  "JSXExpressionContainer",
  "LogicalExpression",
  "ObjectExpression",
  "ParenthesizedExpression",
  "SpreadElement",
  "TemplateLiteral",
  "TSAsExpression",
  "TSNonNullExpression",
  "TSSatisfiesExpression",
]);

// Whether `parent` hands `child` on as class text: a branch, a concatenation, a class helper's
// argument or object key. A member access or a comparison reads the value instead.
function passesOn(parent: ESTree.Node, child: ESTree.Node): boolean {
  if (parent.type === "ConditionalExpression") {
    return child !== parent.test;
  }

  if (parent.type === "BinaryExpression") {
    return parent.operator === "+";
  }

  if (parent.type === "CallExpression") {
    return child !== parent.callee;
  }

  if (parent.type === "Property") {
    return child === parent.key;
  }

  return PASSES_WHOLE.has(parent.type);
}

// Where a value ends up: the parent of the outermost node that still carries it as class text.
function holderOf(node: ESTree.Node): ESTree.Node | null {
  let current = node;
  while (current.parent !== null && passesOn(current.parent, current)) {
    current = current.parent;
  }

  return current.parent;
}

function asClassNameAttribute(node: ESTree.Node | null): ESTree.JSXAttribute | null {
  return node?.type === "JSXAttribute" && isClassNameAttribute(node) ? node : null;
}

// The class attribute a value reaches: written into it, or held by a `const` whose name is. A
// record lookup reads its key rather than passing it on, which keeps records of whole literals legal.
export function reachedClassNameAttribute(
  node: ESTree.Node,
  sourceCode: SourceCode,
): ESTree.JSXAttribute | null {
  const holder = holderOf(node);
  if (
    holder?.type !== "VariableDeclarator" ||
    holder.id.type !== "Identifier" ||
    holder.parent.type !== "VariableDeclaration" ||
    holder.parent.kind !== "const"
  ) {
    return asClassNameAttribute(holder);
  }

  for (const variable of sourceCode.getDeclaredVariables(holder)) {
    for (const reference of variable.references) {
      const attribute = asClassNameAttribute(holderOf(reference.identifier));
      if (attribute !== null) {
        return attribute;
      }
    }
  }

  return null;
}

export interface ReachedClass {
  element: ESTree.JSXElementName;
  tokens: string[];
}

// The tokens of fixed class text and the element whose class attribute the text reaches.
export function reachedClass(node: ESTree.Node, sourceCode: SourceCode): ReachedClass | null {
  const text = staticClassText(node);
  const element = text === null ? null : reachedClassNameAttribute(node, sourceCode)?.parent;
  if (text === null || element?.type !== "JSXOpeningElement") {
    return null;
  }

  return { element: element.name, tokens: classTokensIn(text) };
}
