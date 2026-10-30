import { RuleTester } from "oxlint/plugins-dev";

import { noCrossPlatformBranchRule } from "./no-cross-platform-branch.ts";

function branch(...platforms: string[]) {
  return platforms.map((platform) => ({ messageId: "foreignPlatformBranch", data: { platform } }));
}

function imported(source: string) {
  return [{ messageId: "foreignModuleImport", data: { source } }];
}

new RuleTester().run("no-cross-platform-branch", noCrossPlatformBranchRule, {
  valid: [
    { name: "an iOS comparison", code: 'const ios = Platform.OS === "ios";' },
    { name: "a comparison on something else", code: 'const same = os === "android";' },
    {
      name: "an iOS table with a default",
      code: "const gap = Platform.select({ ios: 12, default: 8 });",
    },
    {
      name: "a switch on iOS",
      code: 'switch (Platform.OS) { case "ios": break; default: break; }',
    },
    { name: "a package that only shares the prefix", code: 'import { x } from "react-domain";' },
  ],
  invalid: [
    {
      name: "an android comparison",
      code: 'if (Platform.OS === "android") { pad(); }',
      errors: branch("android"),
    },
    {
      name: "the literal on the left",
      code: 'const notWeb = "web" !== Platform.OS;',
      errors: branch("web"),
    },
    { name: "loose equality", code: 'const web = Platform.OS == "web";', errors: branch("web") },
    {
      name: "through a namespace",
      code: 'const android = RN.Platform.OS === "android";',
      errors: branch("android"),
    },
    {
      name: "a switch, one report per foreign case",
      code: 'switch (Platform.OS) { case "android": break; case "web": break; case "ios": break; }',
      errors: branch("android", "web"),
    },
    {
      name: "a Platform.select key",
      code: "const gap = Platform.select({ ios: 12, android: 8 });",
      errors: branch("android"),
    },
    {
      name: "a quoted Platform.select key",
      code: 'const gap = Platform.select({ ios: 12, "web": 8 });',
      errors: branch("web"),
    },
    {
      name: "a react-dom subpath",
      code: 'import { createRoot } from "react-dom/client";',
      errors: imported("react-dom/client"),
    },
    {
      name: "a side-effect import",
      code: 'import "react-native-web";',
      errors: imported("react-native-web"),
    },
    { name: "a require", code: 'const dom = require("react-dom");', errors: imported("react-dom") },
    {
      name: "a dynamic import",
      code: 'const web = await import("react-native-web");',
      errors: imported("react-native-web"),
    },
    {
      name: "a re-export",
      code: 'export { createRoot } from "react-dom/client";',
      errors: imported("react-dom/client"),
    },
    {
      name: "a re-export of everything",
      code: 'export * from "react-native-web";',
      errors: imported("react-native-web"),
    },
  ],
});
