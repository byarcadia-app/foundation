import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { staticPropertyKey } from "#src/shared/syntax.ts";

// What Expo Router calls as a function. A prop of a navigator and its screens, and an option of
// theirs; `screenLayout` is a name of its own, so it counts wherever it stands.
const props: ReadonlySet<string> = new Set(["screenLayout", "layout"]);
const options: ReadonlySet<string> = new Set([
  "screenLayout",
  "header",
  "headerTitle",
  "headerLeft",
  "headerRight",
  "headerBackground",
]);

// `SCREAMING_CASE` has no lower-case letter, so a constant is not taken for a component.
const componentName = /^[A-Z][A-Za-z0-9]*$/;
const lowerCase = /[a-z]/;

const routerModule = /^(expo-router(\/|$)|@react-navigation\/)/;

const navigatorRoots: readonly string[] = ["Stack", "Tabs", "Drawer", "Navigator"];
const navigatorParts: ReadonlySet<string> = new Set(["Screen", "Navigator", "Group"]);

// A call that makes a navigator, such as `withLayoutContext` or `createBottomTabNavigator`.
const navigatorFactory = /^(withLayoutContext|create\w*Navigator)$/;

const isComponentName = (name: string): boolean => componentName.test(name) && lowerCase.test(name);

type Found = { node: ESTree.Node; name: string };

// The components an expression may hand on by name, through a ternary, a fallback and a type
// wrapper. A member, such as `Strings.Title`, is read as a constant.
const componentsIn = (node: ESTree.Expression): Found[] => {
  if (node.type === "ConditionalExpression") {
    return [...componentsIn(node.consequent), ...componentsIn(node.alternate)];
  }

  if (node.type === "LogicalExpression") {
    const handedOn = node.operator === "&&" ? [node.right] : [node.left, node.right];

    return handedOn.flatMap(componentsIn);
  }

  if (
    node.type === "TSAsExpression" ||
    node.type === "TSSatisfiesExpression" ||
    node.type === "TSNonNullExpression"
  ) {
    return componentsIn(node.expression);
  }

  return node.type === "Identifier" && isComponentName(node.name)
    ? [{ node, name: node.name }]
    : [];
};

export const noComponentAsNavigatorFunctionRule: Rule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow a component given by name where Expo Router calls a function, such as `screenLayout` or the `header` option.",
    },
    messages: {
      componentByName:
        "Expo Router calls `{{option}}` as a function, so the hooks of `{{name}}` run as the navigator's, and the app crashes when their count changes. Pass a render function instead: `(props) => <{{name}} {...props} />`.",
    },
  },
  createOnce(context) {
    let importsRouter = false;
    const navigators = new Set<string>(navigatorRoots);

    const report = (option: string, value: ESTree.Expression): void => {
      for (const { node, name } of componentsIn(value)) {
        context.report({ node, messageId: "componentByName", data: { option, name } });
      }
    };

    // `layout` is Reanimated's prop too, so it counts on a navigator and its screens alone.
    const isNavigator = (element: ESTree.JSXElementName): boolean => {
      if (element.type === "JSXIdentifier") {
        return navigators.has(element.name);
      }

      return (
        element.type === "JSXMemberExpression" &&
        element.object.type === "JSXIdentifier" &&
        navigators.has(element.object.name) &&
        navigatorParts.has(element.property.name)
      );
    };

    return {
      before() {
        importsRouter = false;
        navigators.clear();
        for (const root of navigatorRoots) {
          navigators.add(root);
        }
      },
      ImportDeclaration(node) {
        importsRouter ||= routerModule.test(node.source.value);
      },
      VariableDeclarator(node) {
        const { id, init } = node;
        if (
          id.type === "Identifier" &&
          init?.type === "CallExpression" &&
          init.callee.type === "Identifier" &&
          navigatorFactory.test(init.callee.name)
        ) {
          navigators.add(id.name);
        }
      },
      JSXOpeningElement(node) {
        for (const attribute of node.attributes) {
          if (attribute.type !== "JSXAttribute" || attribute.name.type !== "JSXIdentifier") {
            continue;
          }

          const { name } = attribute.name;
          const value = attribute.value?.type === "JSXExpressionContainer" && attribute.value;
          if (
            !value ||
            value.expression.type === "JSXEmptyExpression" ||
            !props.has(name) ||
            (name !== "screenLayout" && !isNavigator(node.name))
          ) {
            continue;
          }

          report(name, value.expression);
        }
      },
      // An option is a property of an object: a key such as `header` counts only beside the router.
      ObjectExpression(node) {
        if (!importsRouter) {
          return;
        }

        for (const property of node.properties) {
          const name = staticPropertyKey(property);
          if (property.type === "Property" && name !== null && options.has(name)) {
            report(name, property.value);
          }
        }
      },
    };
  },
});
