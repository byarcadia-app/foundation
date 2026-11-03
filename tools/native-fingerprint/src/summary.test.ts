import { describe, expect, test } from "vite-plus/test";

import { summarize } from "#src/summary.ts";

const autolinking = {
  id: "expoAutolinkingConfig:ios",
  contents: JSON.stringify({
    extraDependencies: [],
    modules: [
      { packageName: "expo-haptics", packageVersion: "57.0.1" },
      { packageName: "expo-updates", packageVersion: "57.0.23" },
    ],
  }),
};

const appConfig = {
  id: "expoConfig",
  contents: JSON.stringify({ ios: { bundleIdentifier: "app.example" }, plugins: ["expo-router"] }),
};

const inStore = (peers: string) => [
  {
    path: `node_modules/.pnpm/expo-font@57.0.4_${peers}/node_modules/expo-font/ios`,
    hash: "f00d",
  },
  {
    id: "expoAutolinkingConfig:ios",
    contents: JSON.stringify({
      modules: [
        {
          packageName: "expo-font",
          path: `/app/node_modules/.pnpm/expo-font@57.0.4_${peers}/node_modules/expo-font`,
        },
      ],
    }),
  },
];

const linked = (platform: string, version: string) => ({
  id: `expoAutolinkingConfig:${platform}`,
  contents: JSON.stringify({ modules: [{ packageName: "expo-haptics", platform, version }] }),
});

const copy = (peers: string, hash: string) => ({
  path: `node_modules/.pnpm/expo-font@57.0.4_${peers}/node_modules/expo-font/ios`,
  hash,
});

const extra = (contents: string) => summarize([{ id: "native-secrets", contents }]).sources;

describe("summarize", () => {
  test("gives each autolinked package and each app config key an entry of its own", () => {
    const { sources } = summarize([autolinking, appConfig]);

    expect(Object.keys(sources)).toEqual([
      "app config ios",
      "app config plugins",
      "expo module expo-haptics",
      "expo module expo-updates",
      "expoAutolinkingConfig:ios",
    ]);
  });

  test("gives each package React Native's autolinking links an entry of its own", () => {
    const rnAutolinking = {
      id: "rncoreAutolinkingConfig:ios",
      contents: JSON.stringify({
        "react-native-mmkv": { root: "node_modules/react-native-mmkv" },
        "react-native-purchases": { root: "node_modules/react-native-purchases" },
      }),
    };

    expect(Object.keys(summarize([rnAutolinking]).sources)).toEqual([
      "rn module react-native-mmkv",
      "rn module react-native-purchases",
    ]);
  });

  test("gives each package of React Native's autolinking an entry in the list Expo SDK 58 writes", () => {
    const rnAutolinking = {
      id: "rncoreAutolinkingConfig:ios",
      contents: JSON.stringify([
        { name: "expo", platforms: { ios: { version: "58.0.19" } } },
        { name: "react-native-mmkv", platforms: { ios: { version: "4.1.0" } } },
      ]),
    };

    expect(Object.keys(summarize([rnAutolinking]).sources)).toEqual([
      "rn module expo",
      "rn module react-native-mmkv",
    ]);
  });

  test("hashes one package at one version the same in any pnpm store path", () => {
    const before = summarize(inStore("@babel+core@7.29.6"));
    const after = summarize(inStore("@babel+core@7.29.7"));

    expect(after).toEqual(before);
    expect(Object.keys(after.sources)).toContain("node_modules/expo-font/ios");
  });

  test("keeps each source of an entry two platforms share, in any order", () => {
    const ios = linked("ios", "57.0.1");
    const android = linked("android", "57.0.1");

    const both = summarize([ios, android]);

    expect(summarize([android, ios])).toEqual(both);
    expect(
      summarize([ios, linked("android", "57.0.2")]).sources["expo module expo-haptics"],
    ).not.toBe(both.sources["expo module expo-haptics"]);
  });

  test("keeps any number of sources of one entry in any order", () => {
    const copies = [copy("a", "aaaa"), copy("b", "bbbb"), copy("c", "cccc")];

    expect(summarize(copies.toReversed())).toEqual(summarize(copies));
  });

  test("leaves out a source Expo did not hash", () => {
    const { sources } = summarize([
      { path: "node_modules/expo-font/ios", hash: null },
      { path: "assets/icon.png", hash: "1c0n" },
    ]);

    expect(sources).toEqual({ "assets/icon.png": "1c0n" });
  });

  test("hashes a source that is not JSON, such as an app's extra source, as text", () => {
    expect(Object.keys(extra("SENTRY_ORG=byarcadia"))).toEqual(["native-secrets"]);
    expect(extra("SENTRY_ORG=byarcadia")).not.toEqual(extra("SENTRY_ORG=other"));
  });
});
