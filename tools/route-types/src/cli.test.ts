import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { consumerApp, runCli, screen, typeCheck, write } from "#test/app.ts";

const declaration = join(".expo", "types", "router.d.ts");

test("writes the route types of an app that has no .expo/ yet, and Href takes only its routes", () => {
  const app = consumerApp({
    routes: ["_layout.tsx", "index.tsx", "post/[id].tsx", "(tabs)/settings.tsx"],
  });

  expect(runCli(app)).toEqual({
    status: 0,
    stdout: `route-types: wrote ${declaration}\n`,
    stderr: "",
  });
  expect(existsSync(join(app, declaration))).toBe(true);
  expect(
    typeCheck(
      app,
      `import type { Href } from "expo-router";

export const home: Href = "/";
export const settings: Href = "/settings";
export const grouped: Href = "/(tabs)/settings";
export const post: Href = "/post/12";
export const postObject: Href = { pathname: "/post/[id]", params: { id: 12 } };
// @ts-expect-error not a route of the app
export const unknown: Href = "/nope";
`,
    ),
  ).toEqual([]);
});

test("rewrites the route types after a route is added", () => {
  const app = consumerApp({ routes: ["index.tsx"] });
  expect(runCli(app)).toMatchObject({ status: 0 });
  write(app, "src/app/added.tsx", screen);

  expect(runCli(app)).toMatchObject({ status: 0 });
  expect(
    typeCheck(
      app,
      `import type { Href } from "expo-router";

export const added: Href = "/added";
`,
    ),
  ).toEqual([]);
});

test("fails when Expo's generator writes nothing", () => {
  const app = consumerApp({ routes: ["index.tsx"] });
  // A directory where the file goes: the generator's write throws, and it only logs the error.
  mkdirSync(join(app, declaration), { recursive: true });

  const run = runCli(app);

  expect(run.status).toBe(1);
  expect(run.stderr).toContain("EISDIR");
  expect(run.stderr).toContain(`route-types: Expo's generator wrote nothing to ${declaration}.\n`);
});

test("takes the routes from the expo-router plugin's root, over src/app/", () => {
  const app = consumerApp({
    routes: ["index.tsx", "profile.tsx"],
    routesDir: "screens",
    router: { root: "./screens" },
  });
  write(app, "src/app/elsewhere.tsx", screen);

  expect(runCli(app)).toMatchObject({ status: 0 });
  expect(
    typeCheck(
      app,
      `import type { Href } from "expo-router";

export const profile: Href = "/profile";
// @ts-expect-error a file under src/app/, which the root replaces
export const elsewhere: Href = "/elsewhere";
`,
    ),
  ).toEqual([]);
});

test("refuses a root outside the app, as expo start does", () => {
  const app = consumerApp({ routes: ["index.tsx"], router: { root: "../outside" } });

  const run = runCli(app);

  expect(run.status).toBe(1);
  expect(run.stderr).toBe(
    "route-types: the expo-router plugin's root, ../outside, is outside the app. Set it to a path inside it.\n",
  );
  expect(existsSync(join(app, declaration))).toBe(false);
});

test("takes the routes from src/app/ over app/", () => {
  const app = consumerApp({ routes: ["index.tsx", "inside.tsx"] });
  write(app, "app/outside.tsx", screen);

  expect(runCli(app)).toMatchObject({ status: 0 });
  expect(
    typeCheck(
      app,
      `import type { Href } from "expo-router";

export const inside: Href = "/inside";
// @ts-expect-error a file under app/, which src/app/ replaces
export const outside: Href = "/outside";
`,
    ),
  ).toEqual([]);
});

test("takes the routes from app/ when the app has no src/app/", () => {
  const app = consumerApp({ routes: ["index.tsx", "about.tsx"], routesDir: "app" });

  expect(runCli(app)).toMatchObject({ status: 0 });
  expect(
    typeCheck(
      app,
      `import type { Href } from "expo-router";

export const about: Href = "/about";
// @ts-expect-error not a route of the app
export const unknown: Href = "/nope";
`,
    ),
  ).toEqual([]);
});

test("refuses an app whose typed routes are off, where expo start writes none", () => {
  const app = consumerApp({ routes: ["index.tsx"], typedRoutes: false });

  const run = runCli(app);

  expect(run.status).toBe(1);
  expect(run.stderr).toContain("experiments.typedRoutes");
  expect(existsSync(join(app, declaration))).toBe(false);
});

test("names expo when the app does not install it", () => {
  const app = consumerApp({ routes: ["index.tsx"], installed: false });

  expect(runCli(app)).toMatchObject({
    status: 1,
    stderr: `route-types: ${app} has no expo installed. Install expo and expo-router.\n`,
  });
});

test("prints its usage and writes nothing when it is given an argument", () => {
  const app = consumerApp({ routes: ["index.tsx"] });

  expect(runCli(app, ["--help"])).toEqual({
    status: 2,
    stdout: "",
    stderr: "Usage: route-types\n",
  });
  expect(existsSync(join(app, declaration))).toBe(false);
});
