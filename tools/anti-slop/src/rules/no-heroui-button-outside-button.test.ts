import { RuleTester } from "oxlint/plugins-dev";

import { noHerouiButtonOutsideButtonRule } from "./no-heroui-button-outside-button.ts";

const errors = [{ messageId: "herouiButtonOutsideButton" }];

new RuleTester().run("no-heroui-button-outside-button", noHerouiButtonOutsideButtonRule, {
  valid: [
    {
      name: "ui's Button",
      code: 'import { Button } from "@byarcadia-app/ui";',
    },
    {
      name: "another heroui-native export",
      code: 'import { LinkButton, Typography } from "heroui-native";',
    },
    {
      name: "a type import of the button's props",
      code: 'import type { ButtonRootProps } from "heroui-native";',
    },
    {
      name: "a namespace import used for another component",
      code: 'import * as Hero from "heroui-native";\n<Hero.Card />;',
    },
  ],
  invalid: [
    {
      name: "a named import",
      code: 'import { Button, Typography } from "heroui-native";',
      errors,
    },
    {
      name: "a renamed import",
      code: 'import { Button as HeroButton } from "heroui-native";',
      errors,
    },
    {
      name: "a namespace member rendered",
      code: 'import * as Hero from "heroui-native";\n<Hero.Button onPress={save} />;',
      errors,
    },
    {
      name: "a member of the namespace member, once for its pair of tags",
      code: 'import * as Hero from "heroui-native";\n<Hero.Button.Label>{label}</Hero.Button.Label>;',
      errors,
    },
    {
      name: "a member read off a require",
      code: 'const HeroButton = require("heroui-native").Button;',
      errors,
    },
    {
      name: "a require gathered into a rest element",
      code: 'const { Card, ...hero } = require("heroui-native");',
      errors,
    },
    {
      name: "a require that names the export beside a rest element, once",
      code: 'const { Button, ...hero } = require("heroui-native");',
      errors,
    },
    {
      name: "a namespace member passed on",
      code: 'import * as Hero from "heroui-native";\nconst Pressable = Hero.Button;',
      errors,
    },
    {
      name: "a member of a namespace destructured",
      code: 'import * as Hero from "heroui-native";\nconst { Button } = Hero;',
      errors,
    },
    {
      name: "a require destructured",
      code: 'const { Button } = require("heroui-native");',
      errors,
    },
    {
      name: "a re-export",
      code: 'export { Button } from "heroui-native";',
      errors,
    },
    {
      name: "a re-export of everything",
      code: 'export * from "heroui-native";',
      errors,
    },
  ],
});
