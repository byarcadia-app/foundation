import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { loadedModule } from "#src/shared/module-source.ts";
import { isStaticMember, isStringLiteral, staticPropertyKey } from "#src/shared/syntax.ts";

const FOREIGN_PLATFORMS: ReadonlySet<string> = new Set(["web", "android"]);
const EQUALITY: ReadonlySet<string> = new Set(["===", "!==", "==", "!="]);

function isWebModule(source: string): boolean {
  return source === "react-native-web" || source === "react-dom" || source.startsWith("react-dom/");
}

function foreignPlatform(node: ESTree.Node): string | null {
  return isStringLiteral(node) && FOREIGN_PLATFORMS.has(node.value) ? node.value : null;
}

function comparedPlatform(node: ESTree.BinaryExpression): string | null {
  if (isStaticMember(node.left, "Platform", "OS")) {
    return foreignPlatform(node.right);
  }

  return isStaticMember(node.right, "Platform", "OS") ? foreignPlatform(node.left) : null;
}

export const noCrossPlatformBranchRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow branching on web or android in an iOS-only app, and importing react-native-web or react-dom.",
    },
    messages: {
      foreignPlatformBranch:
        "This app ships for iOS only, so a `{{platform}}` branch is dead code that reads as support. Delete the branch and keep the iOS path; ported code carries such guards, and they are what to drop.",
      foreignModuleImport:
        "`{{source}}` is a web module, and this app ships for iOS only. Nothing may load it, through `import`, `export … from`, `require` or `import()`.",
    },
  },
  createOnce(context) {
    function reportBranch(node: ESTree.Node, platform: string | null) {
      if (platform !== null) {
        context.report({ node, messageId: "foreignPlatformBranch", data: { platform } });
      }
    }

    function checkModule(node: ESTree.Node) {
      const source = loadedModule(node);
      if (source !== null && isWebModule(source)) {
        context.report({ node, messageId: "foreignModuleImport", data: { source } });
      }
    }

    return {
      ImportDeclaration: checkModule,
      ExportNamedDeclaration: checkModule,
      ExportAllDeclaration: checkModule,
      ImportExpression: checkModule,
      BinaryExpression(node) {
        reportBranch(node, EQUALITY.has(node.operator) ? comparedPlatform(node) : null);
      },
      SwitchStatement(node) {
        if (!isStaticMember(node.discriminant, "Platform", "OS")) {
          return;
        }

        for (const branch of node.cases) {
          reportBranch(branch, branch.test === null ? null : foreignPlatform(branch.test));
        }
      },
      CallExpression(node) {
        checkModule(node);

        const [table] = node.arguments;
        if (
          !isStaticMember(node.callee, "Platform", "select") ||
          table?.type !== "ObjectExpression"
        ) {
          return;
        }

        for (const property of table.properties) {
          const key = staticPropertyKey(property);
          reportBranch(property, key !== null && FOREIGN_PLATFORMS.has(key) ? key : null);
        }
      },
    };
  },
});
