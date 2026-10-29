import type { ESTree } from "@oxlint/plugins";

export function isStringLiteral(node: ESTree.Node): node is ESTree.StringLiteral {
  return node.type === "Literal" && typeof node.value === "string";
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
