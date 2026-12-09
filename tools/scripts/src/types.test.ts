import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vite-plus/test";

import { app, calls, fakeCli, logCalls, run, write } from "#test/fixture.ts";

/** The packages `types` reads through the app: expo-router and the router server it owns. */
function expoRouter(root: string, declaration = "String(routes.files)"): void {
  write(root, "node_modules/expo-router/package.json", '{"name":"expo-router","main":"index.js"}');
  write(root, "node_modules/expo-router/index.js", "module.exports = {};");
  write(
    root,
    "node_modules/expo-router/internal/testing.js",
    [
      'const fs = require("node:fs");',
      "exports.requireContext = (dir, recursive, ignore) =>",
      "  ({ files: fs.readdirSync(dir).sort(), recursive, ignore: String(ignore) });",
    ].join("\n"),
  );
  write(
    root,
    "node_modules/expo-router/_ctx-shared.js",
    "exports.EXPO_ROUTER_CTX_IGNORE = /ignored/;",
  );
  write(
    root,
    "node_modules/@expo/router-server/build/typed-routes/generate.js",
    `exports.getTypedRoutesDeclarationFile = (routes) => ${declaration};`,
  );
  write(root, "src/app/index.tsx", "");
  write(root, "src/app/settings.tsx", "");
}

/** A `uniwind` that writes the file `--dts` names, as the real one does. */
function uniwind(root: string, exit = 0): void {
  fakeCli(
    root,
    "node_modules/.bin/uniwind",
    [
      logCalls(root, "uniwind"),
      "const args = process.argv.slice(2);",
      'require("node:fs").writeFileSync(args[args.indexOf("--dts") + 1], "declare const uniwind: true;\\n");',
      `process.exit(${exit});`,
    ].join("\n"),
  );
}

describe("bascripts types", () => {
  test("writes the router, env and uniwind declarations of the app", () => {
    const root = app();
    expoRouter(root);
    uniwind(root);

    const { status, stdout, stderr } = run(root, ["types"]);
    expect(stderr).toBe("");
    expect(stdout).toBe(
      [
        "types: expo-env.d.ts and .expo/types/router.d.ts written.",
        "types: src/uniwind-types.d.ts written.",
        "",
      ].join("\n"),
    );
    expect(status).toBe(0);
    expect(readFileSync(join(root, ".expo/types/router.d.ts"), "utf8")).toBe(
      "index.tsx,settings.tsx",
    );
    expect(readFileSync(join(root, "expo-env.d.ts"), "utf8")).toBe(
      '/// <reference types="expo/types" />\n',
    );
    expect(readFileSync(join(root, "src/uniwind-types.d.ts"), "utf8")).toBe(
      "declare const uniwind: true;\n",
    );
    expect(calls(root, "uniwind")).toStrictEqual([
      ["generate-artifacts", "--css", "./src/global.css", "--dts", "./src/uniwind-types.d.ts"],
    ]);
  });

  test("reads the routes with the ignore pattern expo-router owns", () => {
    const root = app();
    expoRouter(root, "routes.ignore");
    uniwind(root);

    expect(run(root, ["types"]).status).toBe(0);
    expect(readFileSync(join(root, ".expo/types/router.d.ts"), "utf8")).toBe("/ignored/");
  });

  test("fails, and writes nothing, when expo-router produces no declaration", () => {
    const root = app();
    expoRouter(root, "undefined");
    uniwind(root);

    const { status, stderr } = run(root, ["types"]);
    expect(stderr).toBe("bascripts: expo-router produced no route declarations.\n");
    expect(status).toBe(1);
    expect(existsSync(join(root, "expo-env.d.ts"))).toBe(false);
    expect(calls(root, "uniwind")).toStrictEqual([]);
  });

  test("names an expo-router that does not export what it reads", () => {
    const root = app();
    expoRouter(root);
    write(root, "node_modules/expo-router/internal/testing.js", "exports.other = 1;");
    uniwind(root);

    const { status, stderr } = run(root, ["types"]);
    expect(stderr).toContain("expo-router/internal/testing is not a module this command reads");
    expect(status).toBe(1);
  });

  test("exits with what uniwind exits with", () => {
    const root = app();
    expoRouter(root);
    uniwind(root, 4);

    const { status, stderr } = run(root, ["types"]);
    expect(stderr).toBe("types: uniwind generate-artifacts failed.\n");
    expect(status).toBe(4);
  });

  test("fails when the app has no expo-router", () => {
    const { status, stderr } = run(app(), ["types"]);
    expect(stderr).toContain("bascripts: Cannot find module 'expo-router'");
    expect(status).toBe(1);
  });

  test("fails with a message when the app has no uniwind", () => {
    const root = app();
    expoRouter(root);

    const { status, stderr } = run(root, ["types"]);
    expect(stderr).toContain("bascripts: cannot run `uniwind`");
    expect(status).toBe(1);
  });
});
