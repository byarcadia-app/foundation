import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { ModuleImports, reexportedName } from "./module-imports.ts";
import { loadedModule } from "./module-source.ts";
import { staticMemberName, staticPropertyKey } from "./syntax.ts";

// The module, the one export of it an app may not reach, and the rule's text.
export interface BannedExport {
  source: string;
  name: string;
  description: string;
  messageId: string;
  message: string;
}

// `Hero.Button` in `</Hero.Button.Label>` sits inside the whole tag name, not right under the tag.
function isInClosingTag(node: ESTree.JSXMemberExpression): boolean {
  let current: ESTree.Node = node;
  while (current.parent.type === "JSXMemberExpression") {
    current = current.parent;
  }

  return current.parent.type === "JSXClosingElement";
}

// A rule that reports every way a file reaches one export of one module. A namespace of the
// module passes until the file reads that export off it.
export function defineBannedExportRule(banned: BannedExport): Rule {
  const { source, name, description, messageId, message } = banned;

  return defineRule({
    meta: {
      type: "problem",
      docs: { description },
      messages: { [messageId]: message },
    },
    createOnce(context) {
      const imports = new ModuleImports(source);

      function report(node: ESTree.Node) {
        context.report({ node, messageId });
      }

      function checkPattern(pattern: ESTree.Node) {
        if (pattern.type !== "ObjectPattern") {
          return;
        }

        const named = pattern.properties.find((property) => staticPropertyKey(property) === name);
        // A rest element gathers every export the pattern leaves unnamed: this one, unless named.
        const rest = pattern.properties.find((property) => property.type === "RestElement");
        const reached = named ?? rest;
        if (reached !== undefined) {
          report(reached);
        }
      }

      // `require(…)` and `await import(…)` hand over the module object, which a file reads the
      // export off, destructures, or binds whole to a name.
      function checkLoad(node: ESTree.Node) {
        if (loadedModule(node) !== source) {
          return;
        }

        const moduleObject = node.parent?.type === "AwaitExpression" ? node.parent : node;
        const holder = moduleObject.parent;
        if (holder?.type === "MemberExpression" && holder.object === moduleObject) {
          if (staticMemberName(holder) === name) {
            report(holder);
          }
        } else if (holder?.type === "VariableDeclarator" && holder.init === moduleObject) {
          if (holder.id.type === "Identifier") {
            imports.addNamespace(holder.id.name);
          } else {
            checkPattern(holder.id);
          }
        }
      }

      return {
        before() {
          imports.reset();
        },
        ImportDeclaration(node) {
          if (node.importKind === "type") {
            return;
          }

          for (const { specifier, imported } of imports.record(node)) {
            if (specifier.importKind !== "type" && imported === name) {
              report(specifier);
            }
          }
        },
        ExportNamedDeclaration(node) {
          if (node.source?.value !== source || node.exportKind === "type") {
            return;
          }

          for (const specifier of node.specifiers) {
            if (specifier.exportKind !== "type" && reexportedName(specifier) === name) {
              report(specifier);
            }
          }
        },
        // `export *` hands on every export, this one included; `export * as NS` passes the module
        // on whole, as a namespace import does.
        ExportAllDeclaration(node) {
          if (
            node.source.value === source &&
            node.exportKind !== "type" &&
            node.exported === null
          ) {
            report(node);
          }
        },
        CallExpression: checkLoad,
        ImportExpression: checkLoad,
        VariableDeclarator(node) {
          if (node.init?.type === "Identifier" && imports.isNamespace(node.init.name)) {
            checkPattern(node.id);
          }
        },
        MemberExpression(node) {
          if (imports.namespaceMember(node) === name) {
            report(node);
          }
        },
        // A closing tag repeats its opening tag's name, so only the opening one is reported.
        JSXMemberExpression(node) {
          if (!isInClosingTag(node) && imports.jsxNamespaceMember(node) === name) {
            report(node);
          }
        },
      };
    },
  });
}
