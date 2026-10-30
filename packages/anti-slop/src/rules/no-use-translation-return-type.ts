import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

function isUseTranslationReturnType(node: ESTree.TSTypeReference): boolean {
  const { typeName } = node;
  if (typeName.type !== "Identifier" || typeName.name !== "ReturnType") {
    return false;
  }

  const [argument] = node.typeArguments?.params ?? [];
  if (argument?.type !== "TSTypeQuery") {
    return false;
  }

  return argument.exprName.type === "Identifier" && argument.exprName.name === "useTranslation";
}

export const noUseTranslationReturnTypeRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow `ReturnType<typeof useTranslation>`; against typed i18next resources the type checker fails on it with TS2589.",
    },
    messages: {
      useTranslationReturnType:
        "`ReturnType<typeof useTranslation>` makes the type checker give up with TS2589 (type instantiation is excessively deep) against typed i18next resources, and the error lands on a call site, where it reads as a broken translation key. Every spelling fails: indexed by `t`, destructured, or through an alias. Type `t` as `TFunction` from `i18next`.",
    },
  },
  createOnce(context) {
    return {
      TSTypeReference(node) {
        if (isUseTranslationReturnType(node)) {
          context.report({ node, messageId: "useTranslationReturnType" });
        }
      },
    };
  },
});
