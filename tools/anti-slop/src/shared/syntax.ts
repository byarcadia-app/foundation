import type { ESTree } from "@oxlint/plugins";

export function isStringLiteral(node: ESTree.Node): node is ESTree.StringLiteral {
  return node.type === "Literal" && typeof node.value === "string";
}

export function isInlineFunction(
  node: ESTree.Node,
): node is ESTree.ArrowFunctionExpression | ESTree.Function {
  return node.type === "ArrowFunctionExpression" || node.type === "FunctionExpression";
}

// `a.b` and `a["b"]` name the same member: a rule that read only the first would be dodged by a
// keystroke.
export function staticMemberName(node: ESTree.MemberExpression): string | null {
  const { property } = node;
  if (!node.computed) {
    return property.type === "Identifier" ? property.name : null;
  }

  return isStringLiteral(property) ? property.value : null;
}

// The last static name of the object, so a namespace import cannot hide the member:
// `StyleSheet` for both `StyleSheet.create` and `RN.StyleSheet.create`.
function memberObjectName(node: ESTree.MemberExpression): string | null {
  const { object } = node;
  if (object.type === "Identifier") {
    return object.name;
  }

  return object.type === "MemberExpression" ? staticMemberName(object) : null;
}

// An object property's key fixed at parse time: `{ a: 1 }` and `{ "a": 1 }` alike.
export function staticPropertyKey(node: ESTree.Node): string | null {
  if (node.type !== "Property") {
    return null;
  }

  const { key } = node;
  if (key.type === "Identifier" && !node.computed) {
    return key.name;
  }

  return isStringLiteral(key) ? key.value : null;
}

export function isStaticMember(node: ESTree.Node, object: string, property: string): boolean {
  if (node.type !== "MemberExpression") {
    return false;
  }

  return staticMemberName(node) === property && memberObjectName(node) === object;
}
