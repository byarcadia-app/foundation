import type { ESTree } from "@oxlint/plugins";

import { isStringLiteral } from "./syntax.ts";

// Every way a file loads a module, so `require` and `import()` are no way around a ban.
export function loadedModule(node: ESTree.Node): string | null {
  if (node.type === "ImportDeclaration" || node.type === "ImportExpression") {
    return isStringLiteral(node.source) ? node.source.value : null;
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
