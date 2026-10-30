import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { loadedModule } from "#src/shared/module-source.ts";

// A whole path segment: `./preferences/store` only contains the letters.
const INTO_REFERENCES = /(^|\/)references\//;

export const noReferenceImportRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow loading code from `references/`, where repositories are cloned for reading only.",
    },
    messages: {
      referenceImport:
        "`references/` holds repositories cloned for reading: nothing there is built, linted, type-checked or shipped, and the next sync moves that code without a diff in this repository. Write what you need again here.",
    },
  },
  createOnce(context) {
    function check(node: ESTree.Node) {
      const source = loadedModule(node);
      if (source !== null && INTO_REFERENCES.test(source)) {
        context.report({ node, messageId: "referenceImport" });
      }
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      CallExpression: check,
    };
  },
});
