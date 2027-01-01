import { defineRule } from "@oxlint/plugins";
import type { ESTree, Rule } from "@oxlint/plugins";

import { staticMemberName, staticPropertyKey } from "#src/shared/syntax.ts";

/** What Expo Router calls as a function: a navigator's or a screen's prop, or an option. */
const functionNames: ReadonlySet<string> = new Set([
  "screenLayout",
  "layout",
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

const navigatorRoots: ReadonlySet<string> = new Set(["Stack", "Tabs", "Drawer"]);
const navigatorParts: ReadonlySet<string> = new Set(["Screen", "Navigator", "Group"]);

const isComponentName = (name: string): boolean => componentName.test(name) && lowerCase.test(name);

type Found = { node: ESTree.Node; name: string };

const identifierName = (node: ESTree.Expression): Found[] =>
  node.type === "Identifier" && isComponentName(node.name) ? [{ node, name: node.name }] : [];

// A compound part, such as `Card.Header`, is a component given by name too.
const partName = (node: ESTree.MemberExpression): Found[] => {
  const { object } = node;
  const name = staticMemberName(node);

  return object.type === "Identifier" &&
    isComponentName(object.name) &&
    name !== null &&
    isComponentName(name)
    ? [{ node, name: `${object.name}.${name}` }]
    : [];
};

// The components an expression may hand on by name, through a ternary, a fallback and a type
// wrapper.
const componentsIn = (node: ESTree.Expression): Found[] => {
  if (node.type === "MemberExpression") {
    return partName(node);
  }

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

  return identifierName(node);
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
    const wrapped = new Set<string>();

    const report = (option: string, value: ESTree.Expression): void => {
      for (const { node, name } of componentsIn(value)) {
        context.report({ node, messageId: "componentByName", data: { option, name } });
      }
    };

    // `layout` is Reanimated's prop too, so a JSX attribute counts on a navigator and its screens.
    const isNavigator = (element: ESTree.JSXElementName): boolean => {
      if (element.type === "JSXIdentifier") {
        return navigatorRoots.has(element.name) || wrapped.has(element.name);
      }

      return element.type === "JSXMemberExpression" && navigatorParts.has(element.property.name);
    };

    return {
      before() {
        importsRouter = false;
        wrapped.clear();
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
          init.callee.name === "withLayoutContext"
        ) {
          wrapped.add(id.name);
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
            !functionNames.has(name) ||
            (name !== "screenLayout" && !isNavigator(node.name))
          ) {
            continue;
          }

          report(name, value.expression);
        }
      },
      // An option is a property of an object: a key this generic counts only beside the router.
      ObjectExpression(node) {
        if (!importsRouter) {
          return;
        }

        for (const property of node.properties) {
          const name = staticPropertyKey(property);
          if (property.type === "Property" && name !== null && functionNames.has(name)) {
            report(name, property.value);
          }
        }
      },
    };
  },
});
