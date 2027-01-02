import { describe, expect, test } from "vite-plus/test";

import { app, run, write } from "#test/fixture.ts";

const PROMISE = "Your recipes stay on this iPhone.";
const BUNDLE = "src/localization/en/translation.json";
const EXCEPTIONS = ".ai/privacy-promises.json";

const check = (root: string) => run(root, ["privacy-promises"]);

/** An app with one English bundle that holds `text` under `error.move`. */
function appWith(text: string): string {
  const root = app();
  write(root, BUNDLE, JSON.stringify({ error: { move: text } }));
  return root;
}

function except(root: string, exception: Record<string, string>): void {
  write(root, EXCEPTIONS, JSON.stringify({ exceptions: [exception] }));
}

const EXCEPTION = {
  file: BUNDLE,
  key: "error.move",
  sentence: PROMISE,
  reason: "says where the recipes are after a move that failed",
};

describe("bascripts privacy-promises", () => {
  test("passes on an app with no listing, no review notes and no app config", () => {
    const { status, stdout, stderr } = check(appWith("The app sends your recipes nowhere."));
    expect(stderr).toBe("");
    expect(stdout).toBe("privacy-promises: files read: 1, exceptions: 0, no promise left\n");
    expect(status).toBe(0);
  });

  test("names the file, the key, the sentence and a wording that holds", () => {
    const { status, stderr } = check(appWith(`The move failed. ${PROMISE}`));
    expect(status).toBe(1);
    expect(stderr).toContain(
      [
        `${BUNDLE} error.move`,
        `  says: ${PROMISE}`,
        "  holds: The app keeps your notes on this iPhone and sends none of them.",
      ].join("\n"),
    );
  });

  test.each([
    ["src/localization/de/recipes.json", { a: "Rezepte bleiben auf diesem iPhone." }, "a"],
    ["src/localization/en/ui.json", { a: PROMISE }, "a"],
    ["src/localization/ios/pl.json", { a: "Przepisy zostają na tym iPhonie." }, "a"],
    ["store/listing/app-info/en-US.json", { subtitle: PROMISE }, "subtitle"],
    [
      "store/listing/version/1.0/de-DE.json",
      { description: "Rezepte verlassen dein iPhone nie." },
      "description",
    ],
  ])("reads %s", (file, texts, key) => {
    const root = appWith("Done");
    write(root, file, JSON.stringify(texts));
    const { status, stderr } = check(root);
    expect(stderr).toContain(`${file} ${key}\n`);
    expect(status).toBe(1);
  });

  test("reads the permission texts of the app config and of the files it names", () => {
    const root = appWith("Done");
    write(
      root,
      "app.config.ts",
      `export default { locales: { pl: "./assets/locales/pl.json" }, cameraPermission: "${PROMISE}" };`,
    );
    write(
      root,
      "assets/locales/pl.json",
      JSON.stringify({ NSCameraUsageDescription: "Zdjęcia nigdy nie opuszczają telefonu." }),
    );
    const { stderr } = check(root);
    expect(stderr).toContain("app.config.ts cameraPermission\n");
    expect(stderr).toContain("assets/locales/pl.json NSCameraUsageDescription\n");
  });

  test("reads the review notes in any language, with the line of a wrapped sentence", () => {
    const root = appWith("Done");
    write(root, "store/review/notes.md", "# Notes\n\nRecipes never leave\nthe device.\n");
    const { status, stderr } = check(root);
    expect(stderr).toContain("store/review/notes.md:3 Notes\n");
    expect(status).toBe(1);
  });

  test.each(["fr", "es", "nl"])("has phrases for %s", (language) => {
    const root = appWith("Done");
    write(root, `src/localization/${language}/translation.json`, JSON.stringify({ a: "OK" }));
    const { status, stdout } = check(root);
    expect(stdout).toBe("privacy-promises: files read: 2, exceptions: 0, no promise left\n");
    expect(status).toBe(0);
  });

  test("fails where there are no translations to read", () => {
    const { status, stderr } = check(app());
    expect(stderr).toContain("no translations in src/localization");
    expect(status).toBe(1);
  });
});

describe("an exception", () => {
  test("lets its sentence pass with a reason", () => {
    const root = appWith(PROMISE);
    except(root, EXCEPTION);
    const { status, stdout } = check(root);
    expect(stdout).toContain("exceptions: 1");
    expect(status).toBe(0);
  });

  test.each([
    ["an empty reason", { ...EXCEPTION, reason: " " }],
    ["no reason", { file: EXCEPTION.file, key: EXCEPTION.key, sentence: EXCEPTION.sentence }],
  ])("fails with %s", (_, exception) => {
    const root = appWith(PROMISE);
    except(root, exception);
    const { status, stderr } = check(root);
    expect(stderr).toContain(`${EXCEPTIONS}: exceptions.0.reason: `);
    expect(status).toBe(1);
  });

  test("covers no other sentence, and fails once it covers none", () => {
    const root = appWith("Your photos stay on this iPhone.");
    except(root, EXCEPTION);
    const { status, stderr } = check(root);
    expect(stderr).toContain("says: Your photos stay on this iPhone.");
    expect(stderr).toContain("take the exception out");
    expect(status).toBe(1);
  });
});

function writeUnchecked(root: string, language: string): void {
  const unchecked = [{ language, reason: "a person who reads it checks each release" }];
  write(root, EXCEPTIONS, JSON.stringify({ unchecked }));
}

describe("a language with no phrases", () => {
  const ITALIAN = "src/localization/it/translation.json";

  function italianApp(): string {
    const root = appWith("Done");
    write(root, ITALIAN, JSON.stringify({ a: "Le ricette restano su questo iPhone." }));
    return root;
  }

  test("fails, and says its texts are unchecked", () => {
    const { status, stdout, stderr } = check(italianApp());
    expect(stderr).toContain(
      `UNCHECKED it: no phrases for this language, so this is not a pass (${ITALIAN})`,
    );
    expect(stdout).not.toContain("no promise left");
    expect(status).toBe(1);
  });

  test("passes once a person reads it, and is still named as unchecked", () => {
    const root = italianApp();
    writeUnchecked(root, "it");
    const { status, stdout } = check(root);
    expect(stdout).toContain("UNCHECKED, left to a person: it; no promise left in the other texts");
    expect(status).toBe(0);
  });

  test.each(["ja", "fr"])("fails on an entry for %s, which no unchecked text names", (language) => {
    const root = appWith("Done");
    writeUnchecked(root, language);
    const { status, stderr } = check(root);
    expect(stderr).toContain(`take it out of "unchecked"`);
    expect(stderr).toContain(language);
    expect(status).toBe(1);
  });

  test("fails with no reason", () => {
    const root = italianApp();
    write(root, EXCEPTIONS, JSON.stringify({ unchecked: [{ language: "it" }] }));
    const { status, stderr } = check(root);
    expect(stderr).toContain(`${EXCEPTIONS}: unchecked.0.reason: `);
    expect(status).toBe(1);
  });
});
