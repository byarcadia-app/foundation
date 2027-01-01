import { expect, test } from "vite-plus/test";

import { textsOf, textsOfCode, textsOfMarkdown } from "./texts.ts";

test("names each string of a value by its dotted key", () => {
  expect(textsOf({ empty: { title: "No recipes", tips: ["Add one"] }, count: 2 })).toEqual([
    { key: "empty.title", text: "No recipes" },
    { key: "empty.tips.0", text: "Add one" },
  ]);
});

test("joins the wrapped lines of a markdown text and keeps its heading and first line", () => {
  const markdown = [
    "# Notes",
    "",
    "Recipes stay on",
    "the device.",
    "- One",
    "  more",
    "- Two",
    "",
    "> Quoted",
    "> lines",
    "| a | b |",
  ];
  expect(textsOfMarkdown(markdown.join("\n"))).toEqual([
    { key: "Notes", text: "Notes", line: 1 },
    { key: "Notes", text: "Recipes stay on the device.", line: 3 },
    { key: "Notes", text: "- One more", line: 5 },
    { key: "Notes", text: "- Two", line: 7 },
    { key: "Notes", text: "Quoted lines", line: 9 },
    { key: "Notes", text: "a", line: 11 },
    { key: "Notes", text: "b", line: 11 },
  ]);
});

test("reads the strings an app config gives a property or a constant", () => {
  const source = `
    const CAMERA = 'The app\\'s camera';
    export default { ios: { infoPlist: { "NSCameraUsageDescription": CAMERA } },
      plugins: [["expo-camera", { microphonePermission:
        "Records sound. " +
        "It stays here." }]],
      // camera: "An old text"
      photos: dev ? "Dev" : ("Photos"), name: /* shown */ "Example" };
    const TITLE: string = "Title";`;
  expect(textsOfCode(source)).toEqual([
    { key: "CAMERA", text: "The app's camera" },
    { key: "plugins", text: "expo-camera" },
    { key: "microphonePermission", text: "Records sound. It stays here." },
    { key: "photos", text: "Dev" },
    { key: "photos", text: "Photos" },
    { key: "name", text: "Example" },
    { key: "TITLE", text: "Title" },
  ]);
});
