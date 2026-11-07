import type { ESTree } from "@oxlint/plugins";

import { staticMemberName } from "./syntax.ts";

export interface NamedImport {
  specifier: ESTree.ImportSpecifier;
  imported: string;
}

// The export a specifier brings in, whatever local name it takes: `a` for `import { a as b }`.
export function importedName(specifier: ESTree.ImportSpecifier): string {
  const { imported } = specifier;

  return imported.type === "Identifier" ? imported.name : imported.value;
}

// The source module's name for what a re-export passes on: `a` for `export { a as b } from`.
export function reexportedName(specifier: ESTree.ExportSpecifier): string {
  const { local } = specifier;

  return local.type === "Literal" ? local.value : local.name;
}

// What one file imports, or binds whole, from one module. `createOnce` builds a rule's visitor once for the whole
// run, so the rule calls `reset` from its `before` hook.
export class ModuleImports {
  readonly #source: string;
  readonly #namespaces: Set<string> = new Set();
  readonly #renamed: Map<string, string> = new Map();

  constructor(source: string) {
    this.#source = source;
  }

  reset(): void {
    this.#namespaces.clear();
    this.#renamed.clear();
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
        const name = importedName(specifier);
        this.#renamed.set(specifier.local.name, name);
        named.push({ specifier, imported: name });
      }
    }

    return named;
  }

  // A name bound to the whole module some other way, such as `const NS = require(…)`.
  addNamespace(local: string): void {
    this.#namespaces.add(local);
  }

  isNamespace(local: string): boolean {
    return this.#namespaces.has(local);
  }

  // The export a namespace member names as a tag: `GlassView` for `<GlassEffect.GlassView>`.
  jsxNamespaceMember(node: ESTree.JSXMemberExpression): string | null {
    const { object } = node;
    if (object.type !== "JSXIdentifier" || !this.#namespaces.has(object.name)) {
      return null;
    }

    return node.property.name;
  }

  // The export a namespace member names: `interpolateColor` for `Reanimated.interpolateColor`.
  namespaceMember(node: ESTree.MemberExpression): string | null {
    const { object } = node;
    if (object.type !== "Identifier" || !this.#namespaces.has(object.name)) {
      return null;
    }

    return staticMemberName(node);
  }

  // The export a local name was imported as from this module; none when it came from elsewhere.
  importedAs(local: string): string | null {
    return this.#renamed.get(local) ?? null;
  }

  // The name a callee stands for: a renamed import's original, a namespace member, or a bare name
  // as written. A member of anything but a namespace from this module is none.
  referencedName(node: ESTree.Node): string | null {
    if (node.type === "Identifier") {
      return this.#renamed.get(node.name) ?? node.name;
    }

    return node.type === "MemberExpression" ? this.namespaceMember(node) : null;
  }
}
