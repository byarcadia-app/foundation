import type { ESTree } from "@oxlint/plugins";

import { staticMemberName } from "./syntax.ts";

export interface NamedImport {
  specifier: ESTree.ImportSpecifier;
  imported: string;
}

// What one file imports from one module. `createOnce` builds a rule's visitor once for the whole
// run, so the rule calls `reset` from its `before` hook.
export class ModuleImports {
  readonly #source: string;
  readonly #namespaces: Set<string> = new Set();

  constructor(source: string) {
    this.#source = source;
  }

  reset(): void {
    this.#namespaces.clear();
  }

  // Remembers what the declaration brings in from this module and returns its named imports.
  record(node: ESTree.ImportDeclaration): NamedImport[] {
    if (node.source.value !== this.#source) {
      return [];
    }

    const named: NamedImport[] = [];
    for (const specifier of node.specifiers) {
      if (specifier.type === "ImportNamespaceSpecifier") {
        this.#namespaces.add(specifier.local.name);
      } else if (specifier.type === "ImportSpecifier") {
        const { imported } = specifier;
        named.push({
          specifier,
          imported: imported.type === "Identifier" ? imported.name : imported.value,
        });
      }
    }

    return named;
  }

  // The export a namespace member names: `interpolateColor` for `Reanimated.interpolateColor`.
  namespaceMember(node: ESTree.MemberExpression): string | null {
    const { object } = node;
    if (object.type !== "Identifier" || !this.#namespaces.has(object.name)) {
      return null;
    }

    return staticMemberName(node);
  }
}
