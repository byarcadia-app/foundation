// Holds `rules.ts`'s rules to Listings typed by hand, offline, on the made-up app Example:
// the fields of one locale, and a whole Listing written to a temporary directory.

import { rmSync, unlinkSync } from "node:fs";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vite-plus/test";

import { keptListing, removeTemporary, SETTINGS, VERSION, write } from "#test/store/example-app.ts";

import {
  blockedTermsIn,
  checkAppInfo,
  checkListing,
  checkLocales,
  checkName,
  checkVersion,
  formatFinding,
} from "./rules.ts";

afterAll(removeTemporary);

/** The findings of the Listing in `dir`, one line each as the command prints them. */
function run(dir: string): { status: number; stderr: string } {
  const findings = checkListing(dir).map((finding) => `  ${formatFinding(finding)}`);
  return { status: findings.length > 0 ? 1 : 0, stderr: findings.join("\n") };
}

describe("blockedTermsIn", () => {
  it("catches a stem in its inflections", () => {
    expect(blockedTermsIn("a weather forecasts widget", ["weather forecast"])).toEqual([
      "weather forecast",
    ]);
  });
  it("ignores case and diacritics on either side, ł among them", () => {
    expect(blockedTermsIn("Mniej LEKU, więcej słońca", ["lęk"])).toEqual(["lęk"]);
    expect(blockedTermsIn("Bez lęku", ["LEK"])).toEqual(["LEK"]);
  });
  it("reads a keyword field's commas as the space between words", () => {
    expect(blockedTermsIn("sun,shade,map", ["shade map"])).toEqual(["shade map"]);
  });
  it("matches a term only from the start of a word", () => {
    expect(blockedTermsIn("compass", ["pass"])).toEqual([]);
    expect(blockedTermsIn("a compass rose", ["compass"])).toEqual(["compass"]);
  });
  it("matches a term that ends in $ as a whole word, so AR passes `Arc`", () => {
    expect(blockedTermsIn("Daylight Arc: Sun Path", ["AR$"])).toEqual([]);
    expect(blockedTermsIn("An area for sunrise", ["AR$"])).toEqual([]);
    expect(blockedTermsIn("sun,ar,widget", ["AR$"])).toEqual(["AR$"]);
    expect(blockedTermsIn("Sunrise in AR", ["AR$"])).toEqual(["AR$"]);
  });
  it("folds letters that do not decompose, so `strasse` finds `Straße`", () => {
    expect(blockedTermsIn("Die Straße", ["strasse"])).toEqual(["strasse"]);
    expect(blockedTermsIn("Die STRASSE", ["straße"])).toEqual(["straße"]);
  });
  it("passes text that carries none", () => {
    expect(blockedTermsIn("Golden hour and blue hour", ["compass", "AR$"])).toEqual([]);
  });
});

describe("checkName", () => {
  const file = "app-info/en-US.json";
  const wrong = (detail: string) => [{ file, field: "name", rule: "name", detail }];

  it("holds a name that is not written yet", () => {
    expect(checkName(file, undefined, "Example")).toEqual([]);
  });
  it("holds the brand alone, and the brand followed by `: <phrase>`", () => {
    expect(checkName(file, "Example", "Example")).toEqual([]);
    expect(checkName(file, "Example: Sun Arc", "Example")).toEqual([]);
  });
  it("counts the name in characters up to 30, not in bytes", () => {
    const name = `Example: ${"ż".repeat(21)}`;
    expect(Buffer.byteLength(name)).toBeGreaterThan(30);
    expect(checkName(file, name, "Example")).toEqual([]);
  });
  it("refuses a name that does not open with the brand, or goes on other than with `: <phrase>`", () => {
    for (const name of [
      "Examples: Sun",
      "Sun: Example",
      "Example Sun",
      "Example: ",
      "Example:   Sun",
      "Example: Sun ",
      "Example: : :",
    ]) {
      expect(checkName(file, name, "Example")).toEqual(
        wrong(`\`${name}\` is not \`Example\` or \`Example: <phrase>\``),
      );
    }
  });
  it("refuses a name over 30 characters", () => {
    const name = "Example: Sunrise & Sunset Times";
    expect(checkName(file, name, "Example")).toEqual(
      wrong(`\`${name}\` is 31 characters; the limit is 30`),
    );
  });
});

describe("checkAppInfo", () => {
  const file = "app-info/en-US.json";

  it("holds an empty file: nothing is written yet", () => {
    expect(checkAppInfo(file, {}, ["AR$"])).toEqual([]);
  });
  it("refuses a subtitle over 30 characters", () => {
    const subtitle = "Golden hour and blue hour times";
    expect(checkAppInfo(file, { subtitle }, [])).toEqual([
      { file, field: "subtitle", rule: "limit", detail: "31 characters; the limit is 30" },
    ]);
  });
  it("refuses a blocked term in the name or the subtitle", () => {
    const fields = { name: "Example: Weather Forecast", subtitle: "Compass and sun" };
    expect(checkAppInfo(file, fields, ["weather forecast", "compass"])).toEqual([
      { file, field: "name", rule: "blocked term", detail: "`weather forecast`" },
      { file, field: "subtitle", rule: "blocked term", detail: "`compass` in `Compass`" },
    ]);
  });
});

describe("checkVersion", () => {
  const file = `version/${VERSION}/en-US.json`;

  it("holds an empty file: nothing is written yet", () => {
    expect(checkVersion(file, {}, ["AR$"])).toEqual([]);
  });
  it("refuses a keyword field over 100 bytes, counting bytes, not characters", () => {
    const keywords = `${"ś".repeat(50)},${"a".repeat(8)}`;
    expect(keywords.length).toBeLessThan(100);
    expect(checkVersion(file, { keywords }, [])).toEqual([
      { file, field: "keywords", rule: "limit", detail: "109 bytes; the limit is 100" },
    ]);
  });
  it("holds a keyword field of exactly 100 bytes", () => {
    expect(checkVersion(file, { keywords: "a".repeat(100) }, [])).toEqual([]);
  });
  it("refuses the text fields over their limits", () => {
    const fields = {
      promotionalText: "x".repeat(171),
      description: "x".repeat(4001),
      whatsNew: "x".repeat(4001),
    };
    expect(checkVersion(file, fields, []).map(({ field, rule }) => [field, rule])).toEqual([
      ["promotionalText", "limit"],
      ["description", "limit"],
      ["whatsNew", "limit"],
    ]);
  });
  it("refuses a blocked term in keywords, description, promotional text or what's new", () => {
    const fields = {
      keywords: "sun,ar,widget",
      description: "A weather forecast for the day.",
      promotionalText: "Find north with the COMPASS",
      whatsNew: "Shade map, now calmer.",
    };
    const terms = ["AR$", "weather forecast", "compass", "shade map"];
    expect(checkVersion(file, fields, terms)).toEqual([
      { file, field: "keywords", rule: "blocked term", detail: "`AR`" },
      { file, field: "promotionalText", rule: "blocked term", detail: "`compass` in `COMPASS`" },
      { file, field: "description", rule: "blocked term", detail: "`weather forecast`" },
      { file, field: "whatsNew", rule: "blocked term", detail: "`shade map`" },
    ]);
  });
  it("checks an `indexed:` term in the indexed fields only, so the description may name it", () => {
    const fields = {
      keywords: "labels,avery,envelopes",
      description: "Not affiliated with or endorsed by Avery.",
    };
    expect(checkVersion(file, fields, ["indexed: avery"])).toEqual([
      { file, field: "keywords", rule: "blocked term", detail: "`avery` in `avery`" },
    ]);
    expect(checkAppInfo(file, { subtitle: "Labels for Avery sheets" }, ["indexed:avery"])).toEqual([
      { file, field: "subtitle", rule: "blocked term", detail: "`avery` in `Avery`" },
    ]);
  });
  it("names the word a term sits in when the text keeps its accents as separate marks (NFD)", () => {
    const fields = { promotionalText: "Nuevos hábitos".normalize("NFD") };
    expect(checkVersion(file, fields, ["habit"])).toEqual([
      { file, field: "promotionalText", rule: "blocked term", detail: "`habit` in `hábitos`" },
    ]);
  });
});

describe("checkLocales", () => {
  it("holds exactly the settings' locales, in any order", () => {
    expect(checkLocales([...SETTINGS.locales].toReversed(), "app-info", SETTINGS)).toEqual([]);
  });
  it("names a missing locale's file and an extra one's", () => {
    const found = [...SETTINGS.locales.filter((locale) => locale !== "pl"), "en-AU"];
    expect(checkLocales(found, `version/${VERSION}`, SETTINGS)).toEqual([
      { file: "version/1.0.0/pl.json", field: "(file)", rule: "locales", detail: "missing" },
      {
        file: "version/1.0.0/en-AU.json",
        field: "(file)",
        rule: "locales",
        detail: "not a locale of listing.json",
      },
    ]);
  });
});

describe("checkListing", () => {
  it("holds a Listing that keeps every rule", () => {
    expect(checkListing(keptListing())).toEqual([]);
  });
  it("finds a blocked term from the file in any locale's field", () => {
    const dir = keptListing();
    write(
      join(dir, "version", VERSION, "pl.json"),
      JSON.stringify({ description: "Kompas i weather forecast." }),
    );
    expect(checkListing(dir)).toEqual([
      {
        file: "version/1.0.0/pl.json",
        field: "description",
        rule: "blocked term",
        detail: "`weather forecast`",
      },
    ]);
  });
  it("names a file that is not JSON or carries a key asc does not read", () => {
    const dir = keptListing();
    write(join(dir, "app-info", "pl.json"), "{");
    write(join(dir, "version", VERSION, "en-GB.json"), '{"whatsNew":"New.","subtitle":"x"}');
    expect(checkListing(dir).map(({ file, field, rule }) => ({ file, field, rule }))).toEqual([
      { file: "app-info/pl.json", field: "(file)", rule: "format" },
      { file: "version/1.0.0/en-GB.json", field: "(file)", rule: "format" },
    ]);
  });
  it("names a missing locale in app-info and in the version directory", () => {
    const dir = keptListing();
    unlinkSync(join(dir, "app-info", "de-DE.json"));
    unlinkSync(join(dir, "version", VERSION, "pl.json"));
    expect(checkListing(dir)).toEqual([
      { file: "app-info/de-DE.json", field: "(file)", rule: "locales", detail: "missing" },
      { file: "version/1.0.0/pl.json", field: "(file)", rule: "locales", detail: "missing" },
    ]);
  });
  it("refuses a Listing without a version directory", () => {
    const dir = keptListing();
    rmSync(join(dir, "version"), { recursive: true });
    expect(checkListing(dir).map(({ rule }) => rule)).toEqual(["layout"]);
  });
  it("refuses a Listing without its blocked terms or tracked keywords", () => {
    const dir = keptListing();
    unlinkSync(join(dir, "blocked-terms.txt"));
    unlinkSync(join(dir, "tracked-keywords.json"));
    expect(checkListing(dir)).toEqual([
      {
        file: "blocked-terms.txt",
        field: "(file)",
        rule: "blocked terms",
        detail: "missing; one term per line",
      },
      {
        file: "tracked-keywords.json",
        field: "(file)",
        rule: "tracked keywords",
        detail: "missing",
      },
    ]);
  });
  it("refuses a Listing without its settings", () => {
    const dir = keptListing();
    unlinkSync(join(dir, "listing.json"));
    expect(checkListing(dir)).toEqual([
      { file: "listing.json", field: "(file)", rule: "settings", detail: "missing" },
    ]);
  });
  it("refuses tracked keywords off their shape, naming the entry", () => {
    const dir = keptListing();
    write(join(dir, "tracked-keywords.json"), '{"us":["sunrise",""],"PL":["wschód"]}');
    expect(checkListing(dir).map(({ field, rule }) => ({ field, rule }))).toEqual([
      { field: "us.1", rule: "tracked keywords" },
      { field: "PL", rule: "tracked keywords" },
    ]);
  });
  it("refuses a term with no letter or digit, which would match every field", () => {
    const dir = keptListing();
    write(join(dir, "blocked-terms.txt"), "compass\n—\n$\n");
    expect(checkListing(dir).map(({ detail }) => detail)).toEqual([
      "`—` holds no letter or digit",
      "`$` holds no letter or digit",
    ]);
  });
  it("refuses a blocked-terms file that holds no term", () => {
    const dir = keptListing();
    write(join(dir, "blocked-terms.txt"), "\n  \n");
    expect(checkListing(dir).map(({ detail }) => detail)).toEqual(["holds no term"]);
  });
  it("holds a Listing to its own settings: another brand and locales", () => {
    const dir = keptListing();
    write(join(dir, "listing.json"), JSON.stringify({ brand: "Numberwise", locales: ["en-US"] }));
    const findings = checkListing(dir);
    expect(findings.filter(({ rule }) => rule === "name")).toHaveLength(4);
    expect(findings.filter(({ rule }) => rule === "locales").map(({ file }) => file)).toEqual([
      "app-info/de-DE.json",
      "app-info/en-GB.json",
      "app-info/pl.json",
      "version/1.0.0/de-DE.json",
      "version/1.0.0/en-GB.json",
      "version/1.0.0/pl.json",
    ]);
  });
});

describe("formatFinding", () => {
  it("names the file, the field and the rule", () => {
    const finding = {
      file: "app-info/pl.json",
      field: "name",
      rule: "name",
      detail: "bad",
    } as const;
    expect(formatFinding(finding)).toBe("app-info/pl.json · name — name: bad");
  });
});

describe("checkListing", () => {
  it("exits 1 naming the file, the field and the rule", () => {
    const dir = keptListing();
    write(join(dir, "app-info", "en-GB.json"), JSON.stringify({ name: "Example App: AR Sun" }));
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /^ {2}app-info\/en-GB\.json · name — name: `Example App: AR Sun` is not `Example` or `Example: <phrase>`$/m,
    );
    expect(result.stderr).toMatch(/^ {2}app-info\/en-GB\.json · name — blocked term: `AR`$/m);
  });
  it("exits 1 on a missing locale, a long name and a long keyword field", () => {
    const dir = keptListing();
    unlinkSync(join(dir, "version", VERSION, "de-DE.json"));
    write(join(dir, "app-info", "pl.json"), JSON.stringify({ name: `Example: ${"x".repeat(30)}` }));
    write(join(dir, "version", VERSION, "pl.json"), JSON.stringify({ keywords: "k".repeat(101) }));
    const result = run(dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/version\/1\.0\.0\/de-DE\.json · \(file\) — locales: missing/);
    expect(result.stderr).toMatch(/app-info\/pl\.json · name — name: .* is 39 characters/);
    expect(result.stderr).toMatch(/version\/1\.0\.0\/pl\.json · keywords — limit: 101 bytes/);
  });
  it("exits 0 on a Listing that keeps every rule", () => {
    const result = run(keptListing());
    expect(result.status).toBe(0);
  });
});
