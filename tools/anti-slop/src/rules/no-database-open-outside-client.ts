import { resolve } from "node:path";

import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { importedName, reexportedName } from "#src/shared/module-imports.ts";
import { loadedModule } from "#src/shared/module-source.ts";

const SQLITE_MODULE = "expo-sqlite";
const OPENERS: ReadonlySet<string> = new Set([
  "openDatabaseSync",
  "openDatabaseAsync",
  "SQLiteProvider",
]);
const DEFAULT_OWNER = "src/db/client.ts";

interface OwnerOption {
  owner: string;
}

// oxlint checks the option against `schema` and merges in `defaultOptions` first; this only narrows.
function isOwnerOption(value: unknown): value is OwnerOption {
  return (
    typeof value === "object" &&
    value !== null &&
    "owner" in value &&
    typeof value.owner === "string"
  );
}

// A namespace import reaches every export, so it answers for the openers; otherwise
// `import * as SQLite` would turn the rule off.
function reachesOpener(specifier: ESTree.ImportDeclarationSpecifier): boolean {
  if (specifier.type === "ImportNamespaceSpecifier") {
    return true;
  }

  return (
    specifier.type === "ImportSpecifier" &&
    specifier.importKind !== "type" &&
    OPENERS.has(importedName(specifier))
  );
}

export const noDatabaseOpenOutsideClientRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow expo-sqlite's `openDatabaseSync`, `openDatabaseAsync` and `SQLiteProvider` outside the one file that owns the app's database connection.",
    },
    messages: {
      databaseOpenOutsideClient:
        "`{{owner}}` opens the app's database, with the file name, the options and the pragmas the app chose. Elsewhere, `openDatabaseSync`, `openDatabaseAsync` or `SQLiteProvider` gets that connection only while the file name and options match. With other options or `useNewConnection`, it opens a second connection, with its own transaction state and without the owner's per-connection pragmas, foreign keys among them. Import the connection from `{{owner}}` instead.",
    },
    schema: [
      {
        type: "object",
        properties: {
          owner: { type: "string", minLength: 1 },
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{ owner: DEFAULT_OWNER }],
  },
  createOnce(context) {
    let owner = DEFAULT_OWNER;

    function report(node: ESTree.Node) {
      context.report({ node, messageId: "databaseOpenOutsideClient", data: { owner } });
    }

    function checkWholeModule(node: ESTree.Node) {
      if (loadedModule(node) === SQLITE_MODULE) {
        report(node);
      }
    }

    return {
      // The owner is a path from the app's root, the directory lint runs in; the rule skips that file.
      before() {
        const [option] = context.options;
        owner = isOwnerOption(option) ? option.owner : DEFAULT_OWNER;

        return resolve(context.cwd, owner) !== context.filename;
      },
      ImportDeclaration(node) {
        if (node.source.value !== SQLITE_MODULE || node.importKind === "type") {
          return;
        }

        for (const specifier of node.specifiers) {
          if (reachesOpener(specifier)) {
            report(specifier);
          }
        }
      },
      ExportNamedDeclaration(node) {
        if (node.source?.value !== SQLITE_MODULE || node.exportKind === "type") {
          return;
        }

        for (const specifier of node.specifiers) {
          if (specifier.exportKind !== "type" && OPENERS.has(reexportedName(specifier))) {
            report(specifier);
          }
        }
      },
      ExportAllDeclaration(node) {
        if (node.exportKind !== "type") {
          checkWholeModule(node);
        }
      },
      ImportExpression: checkWholeModule,
      CallExpression: checkWholeModule,
    };
  },
});
