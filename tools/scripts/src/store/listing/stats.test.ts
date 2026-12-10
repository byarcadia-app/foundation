// Holds `stats.ts`'s numbers to Listings typed by hand on the made-up app Example, written to
// a temporary directory.

import { mkdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vite-plus/test";

import {
  removeTemporary,
  SETTINGS,
  temporaryDirectory,
  VERSION,
  write,
} from "#test/store/example-app.ts";
import { fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { formatStats, listingStats } from "./stats.ts";
import { main } from "./sync.ts";

afterAll(removeTemporary);

/** `store listing --stats` on `dir`: no `asc` is called, so the fake answers nothing. */
async function run(dir: string): Promise<{ status: number; stdout: string; stderr: string }> {
  const { asc } = fakeAsc(() => undefined);
  return inProcess("store listing", () =>
    main(["--stats", "--listing", dir], { asc, terminal: typing() }, temporaryDirectory()),
  );
}

type Locale = { appInfo: Record<string, string | null>; version: Record<string, string | null> };

/** A Listing of `VERSION` holding `locales`, with `settings` (Example's by default), in a fresh directory. */
function listing(
  locales: Record<string, Locale>,
  settings: string = JSON.stringify(SETTINGS),
): string {
  const dir = temporaryDirectory();
  write(join(dir, "listing.json"), settings);
  for (const [locale, { appInfo, version }] of Object.entries(locales)) {
    write(join(dir, "app-info", `${locale}.json`), JSON.stringify(appInfo));
    write(join(dir, "version", VERSION, `${locale}.json`), JSON.stringify(version));
  }
  return dir;
}

describe("listingStats", () => {
  it("counts each field against its limit: characters, the keyword field in bytes", () => {
    const dir = listing({
      pl: {
        appInfo: { name: "Example", subtitle: "Wschód i zachód" },
        version: {
          keywords: "słońce,łuk",
          description: "Dzień ze słońcem.",
          promotionalText: "Spokój.",
          whatsNew: "Nowy wygląd.",
        },
      },
    });

    const { version, usage } = listingStats(dir);

    expect(version).toBe(VERSION);
    expect(usage).toEqual([
      {
        locale: "pl",
        fields: {
          name: { used: 7, limit: 30 },
          subtitle: { used: 15, limit: 30 },
          keywords: { used: 13, limit: 100 },
          promotionalText: { used: 7, limit: 170 },
          description: { used: 17, limit: 4000 },
          whatsNew: { used: 12, limit: 4000 },
        },
      },
    ]);
  });

  it("names each word a locale repeats in its name, subtitle and keywords, ignoring case", () => {
    const dir = listing({
      "en-US": {
        appInfo: { name: "Example", subtitle: "Sun Path Tracker" },
        version: { keywords: "path,example,diary,daily diary" },
      },
      pl: {
        appInfo: { name: "Example", subtitle: "Wschód Słońca" },
        version: { keywords: "słońca,zachód" },
      },
    });

    expect(listingStats(dir).repeats).toEqual([
      { locale: "en-US", word: "example", fields: ["name", "keywords"] },
      { locale: "en-US", word: "path", fields: ["subtitle", "keywords"] },
      { locale: "en-US", word: "diary", fields: ["keywords", "keywords"] },
      { locale: "pl", word: "słońca", fields: ["subtitle", "keywords"] },
    ]);
  });

  it("groups the locales whose keyword fields hold the same terms, in the settings' order", () => {
    const info = { name: "Example" };
    const dir = listing({
      pl: { appInfo: info, version: { keywords: "diary,notes" } },
      "de-DE": { appInfo: info, version: { keywords: "Notes, diary" } },
      "en-GB": { appInfo: info, version: { keywords: "sun,path,notes" } },
      "en-US": { appInfo: info, version: { keywords: "sun,path" } },
      "fr-FR": { appInfo: info, version: {} },
    });

    const { usage, identical } = listingStats(dir);

    expect(usage.map(({ locale }) => locale)).toEqual(["en-US", "en-GB", "de-DE", "pl", "fr-FR"]);
    expect(identical).toEqual([["de-DE", "pl"]]);
  });
});

describe("formatStats", () => {
  it("writes the numbers as markdown tables", () => {
    const fields = {
      name: { used: 11, limit: 30 },
      subtitle: { used: 21, limit: 30 },
      keywords: { used: 19, limit: 100 },
      promotionalText: { used: 0, limit: 170 },
      description: { used: 20, limit: 4000 },
      whatsNew: { used: 12, limit: 4000 },
    };

    const markdown = formatStats({
      version: VERSION,
      usage: [{ locale: "pl", fields }],
      repeats: [{ locale: "pl", word: "słońca", fields: ["subtitle", "keywords"] }],
      identical: [],
    });

    expect(markdown).toBe(
      [
        "## Limits used — version 1.0.0",
        "",
        "| locale | name | subtitle | keywords (bytes) | promotional text | description | what's new |",
        "| ------ | ---- | -------- | ---------------- | ---------------- | ----------- | ---------- |",
        "| pl | 11/30 | 21/30 | 19/100 | 0/170 | 20/4000 | 12/4000 |",
        "",
        "## Words repeated in name, subtitle and keywords",
        "",
        "| locale | word | fields |",
        "| ------ | ---- | ------ |",
        "| pl | `słońca` | subtitle, keywords |",
        "",
        "## Keyword fields identical across locales",
        "",
        "None.",
        "",
      ].join("\n"),
    );
  });
});

describe("bascripts store listing --stats", () => {
  it("prints the tables of a Listing", async () => {
    const dir = listing({ pl: { appInfo: { name: "Example" }, version: {} } });
    const result = await run(dir);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("## Limits used — version 1.0.0");
  });

  it("refuses a Listing that holds more than one version directory", async () => {
    const dir = listing({ pl: { appInfo: { name: "Example" }, version: {} } });
    mkdirSync(join(dir, "version", "1.1.0"));
    const result = await run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/2 version directories, not one/);
    expect(result.stdout).toBe("");
  });

  it("refuses a Listing without its settings", async () => {
    const dir = listing({ pl: { appInfo: { name: "Example" }, version: {} } });
    unlinkSync(join(dir, "listing.json"));
    const result = await run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/listing\.json · \(file\) — settings: missing/);
    expect(result.stdout).toBe("");
  });

  it("names the file a locale lacks on either side, before any table", async () => {
    const dir = listing({ pl: { appInfo: { name: "Example" }, version: {} } });
    write(join(dir, "app-info", "en-US.json"), "{}");
    write(join(dir, "version", VERSION, "en-GB.json"), "{}");
    const result = await run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/version\/1\.0\.0\/en-US\.json/);
    expect(result.stderr).toMatch(/app-info\/en-GB\.json/);
    expect(result.stdout).toBe("");
  });
});
