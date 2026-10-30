import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { importedName } from "#src/shared/module-imports.ts";
import { loadedModule } from "#src/shared/module-source.ts";

// The expo-sqlite driver's entry and the file that defines the hook, with or without an extension.
const LIVE_QUERY_MODULE = /^drizzle-orm\/expo-sqlite(\/(index|query)(\.c?js)?)?$/;

function isDrizzle(source: string): boolean {
  return source === "drizzle-orm" || source.startsWith("drizzle-orm/");
}

// A namespace import, `require` and `import()` reach every export, so each answers for
// `useLiveQuery` when its module exports it; otherwise any of them would turn the rule off.
function reachesLiveQuery(specifier: ESTree.ImportDeclarationSpecifier, source: string): boolean {
  if (specifier.type === "ImportNamespaceSpecifier") {
    return LIVE_QUERY_MODULE.test(source);
  }

  return specifier.type === "ImportSpecifier" && importedName(specifier) === "useLiveQuery";
}

// The source module's name for what a re-export passes on: `a` for `export { a as b } from`.
function reexportedName(specifier: ESTree.ExportSpecifier): string {
  const { local } = specifier;

  return local.type === "Literal" ? local.value : local.name;
}

export const noLiveQueryRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow drizzle's `useLiveQuery` in an app whose database reactivity is TanStack Query.",
    },
    messages: {
      liveQuery:
        "Reactivity here is TanStack Query over Drizzle, not drizzle's `useLiveQuery`. Two reactivity systems over one database keep two caches that disagree, and a screen shows whichever one it happens to read. Read through the app's query hooks instead.",
    },
  },
  createOnce(context) {
    function checkWholeModule(node: ESTree.Node) {
      const source = loadedModule(node);
      if (source !== null && LIVE_QUERY_MODULE.test(source)) {
        context.report({ node, messageId: "liveQuery" });
      }
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (!isDrizzle(source)) {
          return;
        }

        for (const specifier of node.specifiers) {
          if (reachesLiveQuery(specifier, source)) {
            context.report({ node: specifier, messageId: "liveQuery" });
          }
        }
      },
      ExportNamedDeclaration(node) {
        const source = node.source?.value;
        if (source === undefined || !isDrizzle(source)) {
          return;
        }

        for (const specifier of node.specifiers) {
          if (reexportedName(specifier) === "useLiveQuery") {
            context.report({ node: specifier, messageId: "liveQuery" });
          }
        }
      },
      ExportAllDeclaration: checkWholeModule,
      ImportExpression: checkWholeModule,
      CallExpression: checkWholeModule,
    };
  },
});
