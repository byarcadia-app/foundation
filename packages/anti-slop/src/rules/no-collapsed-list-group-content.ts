import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { reachedClassNameAttribute, staticClassText, utilityOf } from "#src/shared/class-name.ts";
import { ModuleImports } from "#src/shared/module-imports.ts";

// Beside the `flex: 1` HeroUI gives the content, each leaves Yoga a flex basis of 0.
const COLLAPSING: ReadonlySet<string> = new Set(["flex-none", "flex-initial", "grow-0"]);

// The text primitives a value is drawn with. A component from another file stays out of reach.
const TEXT_NAMES: ReadonlySet<string> = new Set(["Typography", "Text"]);

function enclosingElement(node: ESTree.Node): ESTree.JSXElement | null {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (current.type === "JSXElement") {
      return current;
    }
  }

  return null;
}

const GRAMMAR =
  "Put a bare `ListGroup.ItemTitle` in the item instead, with `flex-1` on the suffix and `truncate` on the value.";

export const noCollapsedListGroupContentRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow classes that collapse HeroUI's `ListGroup.ItemContent`; beside its own `flex: 1` they squeeze the title to nothing.",
    },
    messages: {
      collapsedContent: `\`{{utility}}\` on \`ListGroup.ItemContent\` draws a zero-wide box, so the title beside a value goes blank. HeroUI gives the content \`flex: 1\`, which no class unsets, and next to it \`{{utility}}\` leaves Yoga a flex basis of 0. ${GRAMMAR}`,
      valueBesideContent: `Text in a \`ListGroup.ItemSuffix\` beside a \`ListGroup.ItemContent\` squeezes the title, which wraps one letter per line under a long value. The content's \`flex: 1\` is a flex basis of 0 in Yoga, and the suffix never shrinks, so the value keeps its width and the title gets what is left. ${GRAMMAR}`,
    },
  },
  createOnce(context) {
    const heroui = new ModuleImports("heroui-native");

    // `ListGroup.ItemContent` and the like, with `ListGroup` imported from heroui-native.
    function partName(name: ESTree.JSXElementName): string | null {
      if (name.type !== "JSXMemberExpression" || name.object.type !== "JSXIdentifier") {
        return null;
      }

      const group = heroui.importedAs(name.object.name);

      return group === null ? null : `${group}.${name.property.name}`;
    }

    // The suffix a text element is drawn in, unless a `ListGroup.Item` comes first.
    function enclosingSuffix(node: ESTree.JSXElement): ESTree.JSXElement | null {
      for (
        let current = enclosingElement(node);
        current !== null;
        current = enclosingElement(current)
      ) {
        const name = partName(current.openingElement.name);
        if (name === "ListGroup.ItemSuffix") {
          return current;
        }

        if (name === "ListGroup.Item") {
          return null;
        }
      }

      return null;
    }

    function hasContent(item: ESTree.JSXElement): boolean {
      return item.children.some(
        (child) =>
          child.type === "JSXElement" &&
          partName(child.openingElement.name) === "ListGroup.ItemContent",
      );
    }

    function check(node: ESTree.Node) {
      const text = staticClassText(node);
      const attribute = text === null ? null : reachedClassNameAttribute(node, context.sourceCode);
      const element = attribute?.parent;
      if (text === null || element?.type !== "JSXOpeningElement") {
        return;
      }

      const utility = text.split(/\s+/).find((token) => COLLAPSING.has(utilityOf(token)));
      if (utility !== undefined && partName(element.name) === "ListGroup.ItemContent") {
        context.report({ node, messageId: "collapsedContent", data: { utility } });
      }
    }

    return {
      before() {
        heroui.reset();
      },
      ImportDeclaration(node) {
        heroui.record(node);
      },
      Literal: check,
      TemplateLiteral: check,
      JSXElement(node) {
        const { name } = node.openingElement;
        if (name.type !== "JSXIdentifier" || !TEXT_NAMES.has(name.name)) {
          return;
        }

        const suffix = enclosingSuffix(node);
        const item = suffix === null ? null : enclosingElement(suffix);
        if (
          item !== null &&
          partName(item.openingElement.name) === "ListGroup.Item" &&
          hasContent(item)
        ) {
          context.report({ node, messageId: "valueBesideContent" });
        }
      },
    };
  },
});
