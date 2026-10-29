import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { loadedModule } from "#src/shared/module-source.ts";

function isDrizzle(source: string | null): boolean {
  return source !== null && (source === "drizzle-orm" || source.startsWith("drizzle-orm/"));
}

function importedName(specifier: ESTree.ImportSpecifier): string {
  const { imported } = specifier;

  return imported.type === "Identifier" ? imported.name : imported.value;
}

// A namespace import, `require` and `import()` reach every export, so each answers for
// `useLiveQuery`; otherwise any of them would turn the rule off.
function reachesLiveQuery(specifier: ESTree.ImportDeclarationSpecifier): boolean {
  if (specifier.type === "ImportNamespaceSpecifier") {
    return true;
  }

  return specifier.type === "ImportSpecifier" && importedName(specifier) === "useLiveQuery";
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
      if (isDrizzle(loadedModule(node))) {
        context.report({ node, messageId: "liveQuery" });
      }
    }

    return {
      ImportDeclaration(node) {
        if (!isDrizzle(node.source.value)) {
          return;
        }

        for (const specifier of node.specifiers) {
          if (reachesLiveQuery(specifier)) {
            context.report({ node: specifier, messageId: "liveQuery" });
          }
        }
      },
      ImportExpression: checkWholeModule,
      CallExpression: checkWholeModule,
    };
  },
});
