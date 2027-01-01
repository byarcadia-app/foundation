import { RuleTester } from "oxlint/plugins-dev";

import { noComponentAsNavigatorFunctionRule } from "./no-component-as-navigator-function.ts";

const router = 'import { Stack } from "expo-router";\n';
const errors = [{ messageId: "componentByName" }];

new RuleTester().run("no-component-as-navigator-function", noComponentAsNavigatorFunctionRule, {
  valid: [
    {
      name: "a render function",
      code: `${router}<Stack screenOptions={{ header: (props) => <Header {...props} /> }} />;`,
    },
    {
      name: "a render function by name",
      code: `${router}<Stack.Screen options={{ headerRight: renderSave }} />;`,
    },
    {
      name: "a method",
      code: `${router}const options = { headerLeft() { return <CloseButton />; } };`,
    },
    { name: "a string", code: `${router}const options = { headerTitle: "Settings" };` },
    { name: "a constant", code: `${router}const options = { headerTitle: SETTINGS_TITLE };` },
    { name: "a constant layout", code: "<Stack screenLayout={SCREEN_LAYOUT} />;" },
    { name: "an element", code: `${router}const options = { headerRight: () => <Save /> };` },
    {
      name: "Reanimated's layout transition",
      code: `${router}<Animated.View layout={LinearTransition} />;`,
    },
    {
      name: "a layout transition on a view named for a stack",
      code: `${router}<VStack layout={LinearTransition} />;`,
    },
    {
      name: "a header prop of a component that is no navigator",
      code: `${router}<Section header={SectionHeader} />;`,
    },
    {
      name: "a file that imports no router",
      code: "const column = { header: PriceHeader };",
    },
    {
      name: "a destructured prop renamed to a component",
      code: `${router}const { header: Header } = props;`,
    },
    { name: "another option", code: `${router}const options = { headerStyle: Styles };` },
    {
      name: "a member of a constant",
      code: `${router}const o = { headerTitle: Strings.Settings };`,
    },
    { name: "a layout key of an object", code: `${router}const o = { layout: GridLayout };` },
    { name: "a header prop of a stack", code: "<Stack header={PageHeader} />;" },
    { name: "a group that is no navigator's", code: "<List.Group layout={FadeLayout} />;" },
  ],
  invalid: [
    { name: "screenLayout", code: "<Stack screenLayout={SheetLayout} />;", errors },
    { name: "a navigator's layout", code: "<Stack layout={SheetLayout} />;", errors },
    { name: "a screen's layout", code: "<Tabs.Screen layout={SheetLayout} />;", errors },
    {
      name: "the layout of a navigator wrapped by withLayoutContext",
      code: "const JsStack = withLayoutContext(Navigator); <JsStack layout={SheetLayout} />;",
      errors,
    },
    { name: "a Navigator", code: "<Navigator layout={SheetLayout} />;", errors },
    {
      name: "a screen of a navigator the file creates",
      code: "const Tab = createBottomTabNavigator(); <Tab.Screen layout={SheetLayout} />;",
      errors,
    },
    { name: "screenLayout as a key", code: `${router}const o = { screenLayout: Layout };`, errors },
    { name: "header", code: `${router}<Stack screenOptions={{ header: Header }} />;`, errors },
    {
      name: "headerTitle",
      code: `${router}<Stack.Screen options={{ headerTitle: Logo }} />;`,
      errors,
    },
    {
      name: "headerLeft and headerRight",
      code: `${router}const options = { headerLeft: CloseButton, headerRight: SaveButton };`,
      errors: [...errors, ...errors],
    },
    {
      name: "headerBackground",
      code: `${router}navigation.setOptions({ headerBackground: Backdrop });`,
      errors,
    },
    {
      name: "a file that imports only a type of React Navigation",
      code: 'import type { Options } from "@react-navigation/native-stack";\nconst options = { header: Header };',
      errors,
    },
    {
      name: "a file that imports a router subpath",
      code: 'import { Stack } from "expo-router/stack";\nconst options = { header: Header };',
      errors,
    },
    {
      name: "a branch of a ternary",
      code: `${router}const options = { headerRight: editing ? SaveButton : undefined };`,
      errors,
    },
    { name: "behind a condition", code: "<Stack screenLayout={wide && SheetLayout} />;", errors },
    {
      name: "behind a fallback",
      code: "<Stack screenLayout={layout ?? SheetLayout} />;",
      errors,
    },
    {
      name: "behind satisfies",
      code: `${router}const options = { header: Header satisfies Render };`,
      errors,
    },
  ],
});
