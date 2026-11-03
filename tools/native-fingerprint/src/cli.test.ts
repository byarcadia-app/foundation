import { expect, test } from "vite-plus/test";

import {
  app,
  appConfig,
  expoModules,
  nativeSources,
  read,
  remove,
  run,
  write,
} from "#test/fixture.ts";

test("a check with nothing recorded fails and says how to record it", () => {
  expect(run(app())).toEqual({
    status: 1,
    stdout: "",
    stderr:
      "native-fingerprint: native-fingerprint.json is missing; `native-fingerprint --write` records it.\n",
  });
});

test("`--write` records the fingerprint under the app's version, and a check then passes", () => {
  const root = app();

  const written = run(root, "--write");
  const record: unknown = JSON.parse(read(root, "native-fingerprint.json"));
  const checked = run(root);

  expect(written).toEqual({
    status: 0,
    stdout: expect.stringMatching(
      /^native-fingerprint: recorded [\da-f]{12} for version 1\.0\.0\.\n$/,
    ),
    stderr: "",
  });
  expect(record).toEqual({
    version: "1.0.0",
    hash: expect.stringMatching(/^[\da-f]{40}$/),
    sources: {
      "expo module expo-haptics": expect.stringMatching(/^[\da-f]{40}$/),
      "expoAutolinkingConfig:ios": expect.stringMatching(/^[\da-f]{40}$/),
    },
  });
  expect(checked).toEqual({
    status: 0,
    stdout: "native-fingerprint: the native surface matches version 1.0.0.\n",
    stderr: "",
  });
});

const MOVED = [
  "native-fingerprint: the native surface changed under version 1.0.0:",
  "  added    expo module expo-camera",
  "  changed  expo module expo-haptics",
  "An update built now would reach binaries without it: bump `version` in the app config, then run `native-fingerprint --write`.",
];

test("a check fails on a native change under the recorded version, and names each package that moved", () => {
  const root = app();
  run(root, "--write");
  nativeSources(root, [expoModules({ "expo-camera": "57.0.2", "expo-haptics": "57.0.3" })]);

  expect(run(root)).toEqual({ status: 1, stdout: "", stderr: `${MOVED.join("\n")}\n` });
});

test("a check fails on a version the record does not hold, until `--write` records it", () => {
  const root = app();
  run(root, "--write");
  appConfig(root, { version: "1.1.0", platforms: ["ios"] });
  nativeSources(root, [expoModules({ "expo-haptics": "57.0.3" })]);

  const before = run(root);
  run(root, "--write");

  expect(before).toEqual({
    status: 1,
    stdout: "",
    stderr:
      "native-fingerprint: version is 1.1.0 and native-fingerprint.json records 1.0.0; `native-fingerprint --write` records it.\n",
  });
  expect(run(root).status).toBe(0);
});

test("`--write` refuses a native change under the recorded version, and `--write --force` records it", () => {
  const root = app();
  run(root, "--write");
  nativeSources(root, [expoModules({ "expo-camera": "57.0.2", "expo-haptics": "57.0.3" })]);

  const refused = run(root, "--write");
  const forced = run(root, "--write", "--force");

  expect(refused).toEqual({
    status: 1,
    stdout: "",
    stderr: `${[
      ...MOVED,
      "Only for a release of a native package that changed no native code: `native-fingerprint --write --force`.",
    ].join("\n")}\n`,
  });
  expect(forced.status).toBe(0);
  expect(run(root).status).toBe(0);
});

test.each([["--force"], ["--update"], ["--write", "ios"]])("`%s` prints the usage", (...args) => {
  expect(run(app(), ...args)).toEqual({
    status: 2,
    stdout: "",
    stderr: "Usage: native-fingerprint [--write [--force]]\n",
  });
});

test("outside an Expo app it fails and says where to run it", () => {
  const root = app();
  remove(root, "node_modules/expo");

  expect(run(root)).toEqual({
    status: 1,
    stdout: "",
    stderr:
      "native-fingerprint: `expo/config` does not resolve here; run native-fingerprint at the root of an Expo app.\n",
  });
});

test("fingerprints the platforms the app config names, past Expo's default skips", () => {
  const root = app({ version: "1.0.0", platforms: ["ios", "android", "web"] });

  run(root, "--write");

  expect(JSON.parse(read(root, "fingerprint-options.json"))).toEqual({
    platforms: ["ios", "android"],
    silent: true,
    // The fake's DEFAULT_SOURCE_SKIPS, then ExpoConfigVersions, PackageJsonScriptsAll and GitIgnore.
    sourceSkips: 512 + 1 + 1024 + 2048,
  });
});

test("an app config that names neither iOS nor Android fails", () => {
  expect(run(app({ version: "1.0.0", platforms: ["web"] }), "--write")).toEqual({
    status: 1,
    stdout: "",
    stderr: "native-fingerprint: the app config's `platforms` names neither `ios` nor `android`.\n",
  });
});

test("a record it cannot read, such as one a merge left conflicted, fails until `--write --force` replaces it", () => {
  const root = app();
  write(root, "native-fingerprint.json", '<<<<<<< HEAD\n{ "version": "1.0.0" }\n');

  const checked = run(root);
  const forced = run(root, "--write", "--force");

  expect(checked).toEqual({
    status: 1,
    stdout: "",
    stderr:
      "native-fingerprint: native-fingerprint.json is not a record native-fingerprint wrote; `native-fingerprint --write --force` records it anew.\n",
  });
  expect(forced.status).toBe(0);
  expect(run(root).status).toBe(0);
});

test("an `expo` that lacks a call it makes fails and names the call", () => {
  const root = app();
  write(root, "node_modules/expo/fingerprint.js", "exports.DEFAULT_SOURCE_SKIPS = 512;\n");

  expect(run(root).stderr).toBe(
    [
      "native-fingerprint: the app's `expo/fingerprint` lacks what native-fingerprint calls on Expo SDK 57 and 58:",
      "  `SourceSkips`: Invalid input: expected object, received undefined",
      "  `createFingerprintAsync`: Invalid input: expected function, received undefined",
      "",
    ].join("\n"),
  );
});

test("an `expo` that returns what it cannot read fails and names where", () => {
  const root = app();
  write(root, "fingerprint-sources.json", '[{ "type": "file", "hash": "1c0n" }]');

  expect(run(root).stderr).toBe(
    [
      "native-fingerprint: the app's `expo/fingerprint` returned what native-fingerprint cannot read:",
      "  `sources.0`: Invalid input",
      "",
    ].join("\n"),
  );
});
