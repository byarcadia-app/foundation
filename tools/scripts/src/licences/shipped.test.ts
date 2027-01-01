import { describe, expect, test } from "vite-plus/test";

import { ROOT, project } from "#test/project.ts";

import { bundledPackages, nativePackages, type Run } from "./shipped.ts";

const tree = project({}, [
  { dir: "node_modules/app", manifest: { name: "app", version: "1.0.0" } },
  { dir: "node_modules/app/node_modules/helper", manifest: { name: "helper", version: "2.0.0" } },
  { dir: "node_modules/@scope/pkg", manifest: { name: "@scope/pkg", version: "3.0.0" } },
  { dir: "node_modules/community", manifest: { name: "community", version: "4.0.0" } },
]);

describe("bundledPackages", () => {
  test("names the package of each source by its last node_modules, scoped and nested ones included", () => {
    const sources = [
      "/node_modules/app/build/index.js",
      "/node_modules/app/node_modules/helper/index.js",
      `${ROOT}/node_modules/@scope/pkg/lib/a.js`,
      "/src/app/index.tsx",
      "\u0000polyfill:external-require",
    ];
    expect(bundledPackages(sources, { root: ROOT, tree })).toEqual(
      new Set(["app@1.0.0", "helper@2.0.0", "@scope/pkg@3.0.0"]),
    );
  });

  test("reads a source outside the root at its own path", () => {
    expect(
      bundledPackages(["/project/node_modules/app/a.js"], { root: "/elsewhere", tree }),
    ).toEqual(new Set(["app@1.0.0"]));
  });
});

/** `expo-modules-autolinking`, answering as it does for an app with a debug-only and a local module. */
const run: Run = (command, args) => {
  expect(command).toBe("expo-modules-autolinking");
  expect(args.slice(1)).toEqual(["--platform", "ios", "--json"]);
  return args[0] === "resolve"
    ? JSON.stringify({
        modules: [
          { packageName: "expo-font", packageVersion: "55.0.0", debugOnly: false },
          { packageName: "expo-dev-menu", packageVersion: "7.0.0", debugOnly: true },
          {
            packageName: "app-native",
            exportedPackageName: "$local",
            packageVersion: "",
            debugOnly: false,
          },
        ],
      })
    : JSON.stringify({
        dependencies: {
          community: { root: `${ROOT}/node_modules/community`, platforms: { ios: {} } },
          android: { root: `${ROOT}/node_modules/app`, platforms: { android: {} } },
        },
      });
};

describe("nativePackages", () => {
  test("holds the native code the release app builds, no debug-only module and no local one", () => {
    expect(nativePackages(run, tree)).toEqual(new Set(["expo-font@55.0.0", "community@4.0.0"]));
  });

  test("fails on an output of another shape", () => {
    expect(() => nativePackages(() => "{}", tree)).toThrow('"modules"');
  });
});
