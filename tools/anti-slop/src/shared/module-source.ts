import type { ESTree } from "@oxlint/plugins";

import { isStringLiteral } from "./syntax.ts";

// The module a node loads: `import`, `export … from`, `import()` or `require`, so a ban holds
// whichever of them a file writes.
export function loadedModule(node: ESTree.Node): string | null {
  if (
    node.type === "ImportDeclaration" ||
    node.type === "ImportExpression" ||
    node.type === "ExportAllDeclaration" ||
    node.type === "ExportNamedDeclaration"
  ) {
    return node.source !== null && isStringLiteral(node.source) ? node.source.value : null;
  }

  if (node.type !== "CallExpression" || node.callee.type !== "Identifier") {
    return null;
  }

  const [first] = node.arguments;
  if (node.callee.name !== "require" || first === undefined) {
    return null;
  }

  return isStringLiteral(first) ? first.value : null;
}
