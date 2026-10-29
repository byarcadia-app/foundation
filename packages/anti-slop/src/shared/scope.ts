import type { ESTree, Scope, SourceCode, Variable } from "@oxlint/plugins";

// The binding a name refers to at this node, found by walking the lexical scopes outward.
export function resolveVariable(
  sourceCode: SourceCode,
  identifier: Extract<ESTree.Node, { type: "Identifier" }>,
): Variable | null {
  for (let scope: Scope | null = sourceCode.getScope(identifier); scope !== null;) {
    const variable = scope.set.get(identifier.name);
    if (variable !== undefined) {
      return variable;
    }

    scope = scope.upper;
  }

  return null;
}

// The initializer of a binding declared once, as `const`: nothing can be assigned over it.
export function constantInit(variable: Variable): ESTree.Expression | null {
  const [definition] = variable.defs;
  if (variable.defs.length !== 1 || definition?.type !== "Variable") {
    return null;
  }

  const declarator = definition.node;
  const declaration = definition.parent;
  if (declarator.type !== "VariableDeclarator" || declaration?.type !== "VariableDeclaration") {
    return null;
  }

  return declaration.kind === "const" ? declarator.init : null;
}
