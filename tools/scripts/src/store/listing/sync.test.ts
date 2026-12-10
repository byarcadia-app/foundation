// Holds `sync.ts`'s arguments, its choice of version, its refusals, its check and its apply
// to answers typed by hand, offline: an `asc` answered in process records every call, so "refused
// before any write" is a log without a pull or an apply.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, it } from "vite-plus/test";

import { ASC_APP_ID, keptListing, removeTemporary, write } from "#test/store/example-app.ts";
import {
  NOWHERE,
  exited,
  fakeAsc,
  flagOf,
  inProcess,
  type Run,
  typing,
} from "#test/store/test-tools.ts";

import { main, parseOptions, versionDirectoryRefusal } from "./sync.ts";

type Logged = Run & { calls: string[] };

const pulls = (run: Logged): string[] =>
  run.calls.filter((call) => call.startsWith("metadata pull"));
const plans = (run: Logged): string[] =>
  run.calls.filter((call) => call.startsWith("metadata plan"));
const applies = (run: Logged): string[] =>
  run.calls.filter((call) => call.startsWith("metadata apply"));

describe("parseOptions", () => {
  it("takes no flag as the plan", () => {
    assert.deepEqual(parseOptions([]), {
      pull: false,
      stats: false,
      check: false,
      confirm: false,
      offline: false,
      listing: undefined,
      app: undefined,
    });
  });
  it("takes --check with another listing and another app", () => {
    assert.deepEqual(parseOptions(["--check", "--listing", "x", "--app", "1234567890"]), {
      pull: false,
      stats: false,
      check: true,
      confirm: false,
      offline: false,
      listing: "x",
      app: "1234567890",
    });
  });
  it("takes --stats", () => {
    assert.equal(parseOptions(["--stats"]).stats, true);
  });
  it("takes --confirm", () => {
    assert.equal(parseOptions(["--confirm"]).confirm, true);
  });
  for (const { name, argv } of [
    { name: "--pull with --check", argv: ["--pull", "--check"] },
    { name: "--check with --confirm", argv: ["--check", "--confirm"] },
    { name: "--pull with --confirm", argv: ["--pull", "--confirm"] },
    { name: "--stats with --check", argv: ["--stats", "--check"] },
    { name: "--offline with --pull", argv: ["--offline", "--pull"] },
    { name: "an unknown flag", argv: ["--apply"] },
    { name: "a bare argument", argv: ["pull"] },
  ]) {
    it(`refuses ${name}`, () => {
      assert.throws(
        () => parseOptions(argv),
        /usage: bascripts store listing \[--check \| --confirm \| --pull \| --stats \| --offline\]/,
      );
    });
  }
});

afterAll(removeTemporary);

describe("versionDirectoryRefusal", () => {
  it("lets the first pull create the version directory", () => {
    assert.equal(versionDirectoryRefusal("1.0.0", [], "store/listing"), null);
  });
  it("lets a pull refresh the directory named by the editable version", () => {
    assert.equal(versionDirectoryRefusal("1.0.0", ["1.0.0"], "store/listing"), null);
  });
  it("refuses a release whose directory was not renamed, naming the rename", () => {
    assert.equal(
      versionDirectoryRefusal("2.2.0", ["1.0.0"], "store/listing"),
      "the editable version is 2.2.0 and the listing has no version/2.2.0; a new release is a rename: git mv store/listing/version/1.0.0 store/listing/version/2.2.0",
    );
  });
});

const editable = {
  id: "v214",
  attributes: { versionString: "1.0.0", appVersionState: "PREPARE_FOR_SUBMISSION" },
};
const shipped = {
  id: "v152",
  attributes: { versionString: "1.5.2", appVersionState: "READY_FOR_DISTRIBUTION" },
};
// The version file the fake pull writes, as the pull leaves it.
const PULLED = '{\n  "description": "pulled",\n  "keywords": "one,two"\n}\n';

/**
 * `args` on `listing`, against an asc that lists `versions` and, on a pull, writes one locale of
 * 1.0.0 into its --dir, on one line as asc does, `version` its version file, and reports the version
 * id `pulledId`.
 */
async function pull(
  listing: string,
  versions: { data: { id: string; attributes?: object }[] },
  {
    args = ["--pull"],
    pulledId = "v214",
    version = '{"description":"pulled","keywords":"one,two"}',
  }: { args?: string[]; pulledId?: string; version?: string } = {},
): Promise<Logged> {
  const { asc, calls } = fakeAsc((call, run) => {
    if (call.startsWith("versions list")) {
      return versions;
    }
    if (call.startsWith("metadata pull")) {
      const dir = flagOf(run.args, "--dir") ?? "";
      write(join(dir, "app-info", "en-US.json"), '{"name":"Example"}');
      write(join(dir, "version", "1.0.0", "en-US.json"), version);
      return {
        version: "1.0.0",
        versionId: pulledId,
        appInfoId: "info",
        locales: ["en-US"],
        fileCount: 2,
        files: [],
      };
    }
    return undefined;
  });
  const app = args.includes("--app") ? [] : ["--app", ASC_APP_ID];
  const result = await inProcess("store listing", () =>
    main([...args, ...app, "--listing", listing], { asc, terminal: typing() }, NOWHERE),
  );
  return { ...result, calls };
}

describe("store listing --pull", () => {
  const made: string[] = [];
  afterAll(() => {
    for (const dir of made) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** A fresh directory by its real path — git reports real paths and macOS keeps $TMPDIR behind a symlink. */
  function scratch(prefix: string): string {
    const dir = realpathSync(mkdtempSync(join(tmpdir(), `store-listing-${prefix}-`)));
    made.push(dir);
    return dir;
  }

  // A hook exports GIT_DIR; inherited, it would aim the scratch repository's git at the hook's.
  const REPOSITORY_VARS = new Set(
    spawnSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" })
      .stdout.split("\n")
      .filter(Boolean),
  );
  const scratchEnv = { ...process.env };
  for (const name of REPOSITORY_VARS) {
    delete scratchEnv[name];
  }

  function git(cwd: string, ...args: string[]): void {
    const result = spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", env: scratchEnv });
    if (result.status !== 0) {
      throw new Error(`git ${args.join(" ")} in ${cwd}: ${result.stderr}`);
    }
  }

  /** A repository with one commit; `files` are committed under its listing, `store/listing`. */
  function repo(files: Record<string, string> = {}): { root: string; listing: string } {
    const root = scratch("repo");
    const listing = join(root, "store", "listing");
    git(root, "init", "-q", "-b", "main");
    write(join(root, "README.md"), "");
    for (const [path, content] of Object.entries(files)) {
      write(join(listing, path), content);
    }
    git(root, "add", ".");
    git(
      root,
      "-c",
      "user.email=t@example.com",
      "-c",
      "user.name=t",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "-qm",
      "one",
    );
    return { root, listing };
  }

  it("writes the editable version's listing, pulled by its version string", async () => {
    const { listing } = repo();
    const run = await pull(listing, { data: [shipped, editable] });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(pulls(run), [
      `metadata pull --app ${ASC_APP_ID} --version 1.0.0 --platform IOS --dir ${listing} --force --output json`,
    ]);
    assert.equal(readFileSync(join(listing, "version", "1.0.0", "en-US.json"), "utf8"), PULLED);
  });

  it("writes each pulled file one field per line, as oxfmt formats it", async () => {
    const { listing } = repo();
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(
      readFileSync(join(listing, "app-info", "en-US.json"), "utf8"),
      '{\n  "name": "Example"\n}\n',
    );
    assert.equal(readFileSync(join(listing, "version", "1.0.0", "en-US.json"), "utf8"), PULLED);
  });

  it("refuses a pulled file that is not JSON and names the restore", async () => {
    const { listing } = repo();
    const run = await pull(listing, { data: [editable] }, { version: '{"description":' });
    assert.equal(run.status, 1);
    assert.match(
      run.stderr,
      /not JSON: version\/1\.0\.0\/en-US\.json · \(file\) — format: .*git restore/,
    );
  });

  it("pulls the app --app names", async () => {
    const { listing } = repo();
    const run = await pull(
      listing,
      { data: [editable] },
      { args: ["--pull", "--app", "1234567890"] },
    );
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(pulls(run), [
      `metadata pull --app 1234567890 --version 1.0.0 --platform IOS --dir ${listing} --force --output json`,
    ]);
  });

  it("refreshes a committed listing in place", async () => {
    const { listing } = repo({ "version/1.0.0/en-US.json": '{"description":"old"}\n' });
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(readFileSync(join(listing, "version", "1.0.0", "en-US.json"), "utf8"), PULLED);
  });

  it("refuses uncommitted edits in the listing before any asc call", async () => {
    const { listing } = repo({ "version/1.0.0/en-US.json": '{"description":"old"}\n' });
    writeFileSync(join(listing, "version", "1.0.0", "en-US.json"), '{"description":"mine"}\n');
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /uncommitted edits.*\n.*version\/1\.0\.0\/en-US\.json/);
    assert.deepEqual(run.calls, []);
    assert.equal(
      readFileSync(join(listing, "version", "1.0.0", "en-US.json"), "utf8"),
      '{"description":"mine"}\n',
    );
  });

  it("refuses an untracked file in the listing before any asc call", async () => {
    const { listing } = repo();
    write(join(listing, "app-info", "en-US.json"), '{"name":"mine"}\n');
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /uncommitted edits.*\n.*app-info\/en-US\.json/);
    assert.deepEqual(run.calls, []);
  });

  it("pulls over uncommitted edits to the files beside the listing, which a pull leaves alone", async () => {
    const { listing } = repo({ "blocked-terms.txt": "cbt\n" });
    writeFileSync(join(listing, "blocked-terms.txt"), "cbt\nweather forecast\n");
    write(join(listing, "tracked-keywords.json"), '{"us":[]}\n');
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(
      readFileSync(join(listing, "blocked-terms.txt"), "utf8"),
      "cbt\nweather forecast\n",
    );
  });

  it("fails when asc pulls another version than it was named, saying how to restore only what it wrote", async () => {
    const { listing } = repo({ "version/1.0.0/en-US.json": '{"description":"old"}\n' });
    const run = await pull(listing, { data: [editable] }, { pulledId: "v999" });
    assert.equal(run.status, 1);
    assert.match(
      run.stderr,
      /asc pulled version 1\.0\.0 \(v999\), not the editable 1\.0\.0 \(v214\)/,
    );
    // The files beside the listing may hold uncommitted edits, which the pull let through.
    const written = `${listing}/app-info ${listing}/version`;
    assert.ok(
      run.stderr.includes(`git restore ${written} && git clean -fd ${written}`),
      `no restore of app-info/ and version/ alone in: ${run.stderr}`,
    );
  });

  it("refuses when no version is editable, saying to create one", async () => {
    const { listing } = repo();
    const run = await pull(listing, { data: [shipped] });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /create the next one in App Store Connect/);
    assert.deepEqual(pulls(run), []);
  });

  it("refuses a version directory that was not renamed, saying how to rename it", async () => {
    const { listing } = repo({ "version/0.9.0/en-US.json": "{}\n" });
    const run = await pull(listing, { data: [editable] });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /git mv .*version\/0\.9\.0 .*version\/1\.0\.0/);
    assert.deepEqual(pulls(run), []);
  });

  it("fails on a versions reply of an unexpected shape instead of pulling", async () => {
    const { listing } = repo();
    const run = await pull(listing, { data: [{ id: "v214" }] });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /answered an unexpected shape/);
    assert.deepEqual(pulls(run), []);
  });
});

/** `listing`'s `pl` description opens with a blocked term, so its rules find one. */
function withBlockedTerm(listing: string): string {
  const file = join(listing, "version", "1.0.0", "pl.json");
  const fields = JSON.parse(readFileSync(file, "utf8"));
  write(
    file,
    JSON.stringify({ ...fields, description: `weather forecast. ${fields.description}` }),
  );
  return listing;
}

describe("the plan, --check and --confirm", () => {
  const made: string[] = [];
  afterAll(() => {
    for (const dir of made) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  const clean = {
    dir: "x",
    filesScanned: 20,
    issues: [],
    errorCount: 0,
    warningCount: 0,
    valid: true,
  };

  type Item = {
    scope: "app-info" | "version";
    locale: string;
    field: string;
    from?: string;
    to?: string;
  };
  /** One field of asc's plan, in the shape `metadata plan` prints it. */
  function item(
    at: Pick<Item, "scope" | "locale" | "field">,
    change: { from?: string; to?: string },
  ): Item {
    return { ...at, ...change };
  }
  type Items = { adds?: Item[]; updates?: Item[]; deletes?: Item[] };
  /** asc's plan for 1.0.0, as `metadata plan` prints it: the review envelope around the plan itself. */
  function plan({ adds = [], updates = [], deletes = [] }: Items = {}, versionId = "v214"): object {
    const calls = [
      { operation: "update_localization", scope: "app-info", count: 1 },
      { operation: "update_localization", scope: "version", count: 1 },
    ];
    const changes = adds.length + updates.length + deletes.length;
    return {
      schemaVersion: 1,
      command: "metadata plan",
      planHash: "63c0",
      plan: {
        appId: ASC_APP_ID,
        version: "1.0.0",
        versionId,
        dryRun: true,
        includes: ["localizations"],
        adds,
        updates,
        deletes,
        ...(changes > 0 ? { apiCalls: calls } : {}),
      },
    };
  }
  /** asc's reply to an apply of `plan`, every localization written. */
  const applied = {
    appId: ASC_APP_ID,
    version: "1.0.0",
    versionId: "v214",
    dryRun: false,
    applied: true,
    includes: ["localizations"],
    adds: [],
    updates: [],
    deletes: [],
    actions: [{ scope: "app-info", locale: "pl", action: "update", status: "succeeded" }],
    total: 1,
    succeeded: 1,
  };

  /** What asc answers: `report` is `metadata validate`'s, printed whole and with `exit`, text as it is. */
  type Answers = {
    versions?: object;
    report?: object;
    /** `metadata validate`'s output when it is not JSON. */
    reportText?: string;
    exit?: number;
    plan?: object;
    approved?: object;
    applied?: object;
    terminal?: ReturnType<typeof typing>;
  };

  /** `args` on `listing`, against an asc that answers as `answers` say, at `terminal`. */
  async function run(listing: string, args: string[], answers: Answers = {}): Promise<Logged> {
    const terminal = answers.terminal ?? typing();
    const printed = answers.reportText ?? JSON.stringify(answers.report ?? clean);
    const { asc, calls } = fakeAsc((call) => {
      if (call.startsWith("versions list")) {
        return answers.versions ?? { data: [shipped, editable] };
      }
      if (call.startsWith("metadata validate")) {
        return exited(
          answers.exit ?? 0,
          `${printed}
`,
        );
      }
      if (call.startsWith("metadata plan")) {
        return answers.plan ?? plan();
      }
      if (call.startsWith("metadata approve")) {
        return answers.approved ?? { planHash: "63c0" };
      }
      if (call.startsWith("metadata apply")) {
        return answers.applied ?? applied;
      }
      return undefined;
    });
    const app = args.includes("--app") ? [] : ["--app", ASC_APP_ID];
    const result = await inProcess("store listing", () =>
      main([...args, ...app, "--listing", listing], { asc, terminal }, NOWHERE),
    );
    return { ...result, calls };
  }

  describe("the plan", () => {
    it("reads the editable version's plan after the offline checks, and says when the store matches", async () => {
      const listing = keptListing();
      const result = await run(listing, ["--check"]);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(result.calls.slice(0, 3), [
        "--version",
        `metadata validate --dir ${listing} --check-urls --output json`,
        `versions list --app ${ASC_APP_ID} --platform IOS --paginate --output json`,
      ]);
      assert.match(
        result.calls[3] ?? "",
        new RegExp(
          `^metadata plan --app ${ASC_APP_ID} --version 1\\.0\\.0 --platform IOS --dir ${listing} --review-dir \\S+ --output json$`,
        ),
      );
      assert.equal(result.calls.length, 4);
      assert.match(result.stdout, /matches App Store Connect's 1\.0\.0/);
    });

    it("plans the app --app names", async () => {
      const listing = keptListing();
      const result = await run(listing, ["--check", "--app", "1234567890"]);
      assert.equal(result.status, 0, result.stderr);
      assert.equal(
        result.calls[2],
        "versions list --app 1234567890 --platform IOS --paginate --output json",
      );
      assert.match(result.calls[3] ?? "", /^metadata plan --app 1234567890 /);
    });

    it("prints every drifting field by locale, the store's value first, and exits 0 without a flag", async () => {
      const drift = plan({
        adds: [
          item(
            { scope: "version", locale: "en-US", field: "promotionalText" },
            { to: "Write down the good moments." },
          ),
        ],
        updates: [
          item(
            { scope: "app-info", locale: "pl", field: "name" },
            { from: "Example: Dziennik i Nawyki", to: "Example" },
          ),
          item(
            { scope: "version", locale: "de-DE", field: "whatsNew" },
            { from: "Ein neues Example." },
          ),
        ],
      });
      const result = await run(keptListing(), [], { plan: drift });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /drifts from App Store Connect's 1\.0\.0 in 3 field\(s\):$/m);
      assert.deepEqual(
        result.stdout.split("\n").filter((line) => line.startsWith("  ")),
        [
          "  de-DE · whatsNew — store `Ein neues Example.`, listing empty",
          "  en-US · promotionalText — store empty, listing `Write down the good moments.`",
          "  pl · name — store `Example: Dziennik i Nawyki`, listing `Example`",
          "  an apply makes 2 call(s): update_localization ×1 (app-info), update_localization ×1 (version)",
        ],
      );
    });

    it("shows a long value on one line, cut after 60 characters", async () => {
      const to = `${"Notice the good. ".repeat(10)}\n\nTerms: https://example.com/terms/`;
      const drift = plan({
        updates: [
          item({ scope: "version", locale: "en-US", field: "description" }, { from: "Old.", to }),
        ],
      });
      const result = await run(keptListing(), [], { plan: drift });
      assert.equal(result.status, 0, result.stderr);
      assert.match(
        result.stdout,
        /^ {2}en-US · description — store `Old\.`, listing `Notice the good\. Notice the good\. Notice the good\. Notice th…`$/m,
      );
    });

    it("exits 1 on drift alone with --check", async () => {
      const drift = plan({
        updates: [
          item(
            { scope: "app-info", locale: "pl", field: "name" },
            { from: "Example: Journal", to: "Example" },
          ),
        ],
      });
      const result = await run(keptListing(), ["--check"], { plan: drift });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /^ {2}pl · name — store `Example: Journal`, listing `Example`$/m);
      assert.match(result.stderr, /^store listing — 1 drifting field\(s\) in /m);
    });

    it("refuses a locale the listing lacks instead of planning its deletion, and --check counts it", async () => {
      const drift = plan({
        deletes: [item({ scope: "app-info", locale: "en-AU", field: "name" }, { from: "Example" })],
      });
      const result = await run(keptListing(), ["--check"], { plan: drift });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /^ {2}en-AU · name — store `Example`, listing has no en-AU$/m);
      assert.match(
        result.stderr,
        /en-AU is in App Store Connect and not in the listing.*remove it in App Store Connect/,
      );
      assert.match(result.stderr, /^store listing — 1 drifting field\(s\) and 1 refusal\(s\) in /m);
    });

    it("plans a deleted field of a locale the listing holds as drift, not as a missing locale", async () => {
      const drift = plan({
        deletes: [
          item({ scope: "version", locale: "en-US", field: "promotionalText" }, { from: "Old." }),
        ],
      });
      const result = await run(keptListing(), ["--check"], { plan: drift });
      assert.equal(result.status, 1);
      assert.match(result.stdout, /^ {2}en-US · promotionalText — store `Old\.`, listing empty$/m);
      assert.match(result.stderr, /^store listing — 1 drifting field\(s\) in /m);
    });

    it("ends in the verdict, not a crash, when listing.json is missing", async () => {
      const listing = keptListing();
      rmSync(join(listing, "listing.json"));
      const result = await run(listing, ["--check"]);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /listing\.json · \(file\) — settings: missing/);
    });

    it("names the findings, then refuses when no version is editable, before any plan", async () => {
      const result = await run(withBlockedTerm(keptListing()), [], {
        versions: { data: [shipped] },
      });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /^ {2}version\/1\.0\.0\/pl\.json · description — blocked term: `weather forecast`$/m,
      );
      assert.match(result.stderr, /create the next one in App Store Connect/);
      assert.deepEqual(plans(result), []);
    });

    it("refuses a version directory that was not renamed, before any plan", async () => {
      const result = await run(keptListing("0.9.0"), []);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /git mv .*version\/0\.9\.0 .*version\/1\.0\.0/);
      assert.deepEqual(plans(result), []);
    });

    it("fails when asc plans another version than the editable one", async () => {
      const result = await run(keptListing(), [], { plan: plan({}, "v999") });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /asc planned version 1\.0\.0 \(v999\), not the editable 1\.0\.0 \(v214\)/,
      );
    });

    it("fails on a plan of an unexpected shape", async () => {
      const result = await run(keptListing(), [], { plan: { plan: { version: "1.0.0" } } });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /answered an unexpected shape/);
    });
  });

  describe("--check", () => {
    it("exits 1 on a blocked term asc does not look for, naming where it is", async () => {
      const result = await run(withBlockedTerm(keptListing()), ["--check"]);
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /^ {2}version\/1\.0\.0\/pl\.json · description — blocked term: `weather forecast`$/m,
      );
    });

    it("still names the rules' findings when asc fails", async () => {
      const listing = keptListing();
      write(
        join(listing, "app-info", "pl.json"),
        JSON.stringify({ name: "Example: weather forecast" }),
      );
      const result = await run(listing, ["--check"], {
        reportText: "Usage: asc metadata validate",
        exit: 2,
      });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /^ {2}app-info\/pl\.json · name — blocked term: `weather forecast`$/m,
      );
      assert.match(result.stderr, /`asc metadata validate .*` exited 2/);
    });

    it("reports asc's errors and warnings as findings and exits 1", async () => {
      const issue = { scope: "app-info", file: "x/app-info/en-US.json", locale: "en-US" };
      const report = {
        ...clean,
        issues: [
          {
            ...issue,
            field: "subtitle",
            severity: "error",
            message: "subtitle exceeds 30 characters",
            length: 45,
            limit: 30,
          },
          {
            ...issue,
            field: "privacyPolicyUrl",
            severity: "warning",
            message: "privacy policy URL could not be checked",
          },
        ],
        errorCount: 1,
        warningCount: 1,
        valid: false,
      };
      const result = await run(keptListing(), ["--check"], { report, exit: 1 });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /^ {2}en-US · subtitle — asc: subtitle exceeds 30 characters \(error\)$/m,
      );
      assert.match(
        result.stderr,
        /^ {2}en-US · privacyPolicyUrl — asc: privacy policy URL could not be checked \(warning\)$/m,
      );
    });

    it("exits 1 on asc's warnings alone, which asc itself passes with exit 0", async () => {
      const report = {
        ...clean,
        issues: [
          {
            scope: "version",
            file: "x/version/1.0.0/de-DE.json",
            locale: "de-DE",
            field: "supportUrl",
            severity: "warning",
            message: "support URL resolves to a site root instead of a dedicated page",
          },
        ],
        warningCount: 1,
      };
      const result = await run(keptListing(), ["--check"], { report, exit: 0 });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /^ {2}de-DE · supportUrl — asc: support URL resolves to a site root instead of a dedicated page \(warning\)$/m,
      );
    });

    it("exits 1 when asc calls the listing invalid without naming an issue", async () => {
      const result = await run(keptListing(), ["--check"], {
        report: { ...clean, errorCount: 1, valid: false },
        exit: 1,
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /asc: not valid, with no issue named/);
    });

    it("fails on a validate report of an unexpected shape", async () => {
      const result = await run(keptListing(), ["--check"], { report: { valid: true } });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /answered an unexpected shape/);
    });

    it("refuses --check with --pull before any asc call", async () => {
      const result = await run(keptListing(), ["--check", "--pull"]);
      assert.equal(result.status, 1);
      assert.deepEqual(result.calls, []);
    });
  });

  describe("--confirm", () => {
    const drift = plan({
      updates: [
        item(
          { scope: "app-info", locale: "pl", field: "name" },
          { from: "Example: Journal", to: "Example" },
        ),
      ],
    });

    it("refuses --confirm without a terminal before any asc call", async () => {
      const result = await run(keptListing(), ["--confirm"], { plan: drift });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /needs a person at a terminal/);
      assert.deepEqual(result.calls, []);
    });

    it("refuses --confirm with --check before any asc call", async () => {
      const result = await run(keptListing(), ["--confirm", "--check"], {
        plan: drift,
        terminal: typing("y"),
      });
      assert.equal(result.status, 1);
      assert.deepEqual(result.calls, []);
    });

    it("applies once on a green plan, after the question is answered y, held to that plan, never with --allow-deletes", async () => {
      const listing = keptListing();
      const terminal = typing("y");
      const result = await run(listing, ["--confirm"], { plan: drift, terminal: terminal });
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(terminal.asked, [
        `Apply 1 change(s) to "Example" (${ASC_APP_ID}) v1.0.0? [y/N] `,
      ]);
      const review = /--review-dir (\S+)/.exec(plans(result)[0] ?? "")?.[1];
      assert.ok(review !== undefined, `no review directory in: ${result.calls.join("\n")}`);
      assert.deepEqual(
        result.calls.filter((call) => call.startsWith("metadata approve")),
        [`metadata approve --review-dir ${review} --all --output json`],
      );
      assert.deepEqual(applies(result), [
        `metadata apply --app ${ASC_APP_ID} --version 1.0.0 --platform IOS --dir ${listing} --review-dir ${review} --confirm --output json`,
      ]);
      assert.match(result.stdout, /applied 1 of 1 localization\(s\) to 1\.0\.0/);
    });

    it("applies nothing when asc approved another plan than the one read", async () => {
      const result = await run(keptListing(), ["--confirm"], {
        plan: drift,
        approved: { planHash: "other" },
        terminal: typing("y"),
      });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /approved plan other, not the one read \(63c0\); nothing was changed/,
      );
      assert.deepEqual(applies(result), []);
    });

    it("applies nothing on a red check, before any read of the store", async () => {
      const result = await run(withBlockedTerm(keptListing()), ["--confirm"], {
        plan: drift,
        terminal: typing("y"),
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /nothing applied: 1 finding\(s\)/);
      assert.deepEqual(plans(result), []);
      assert.deepEqual(applies(result), []);
    });

    it("applies nothing when the plan deletes a locale the listing lacks", async () => {
      const red = plan({
        deletes: [item({ scope: "app-info", locale: "en-AU", field: "name" }, { from: "Example" })],
      });
      const result = await run(keptListing(), ["--confirm"], { plan: red, terminal: typing("y") });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /nothing applied: 1 refusal\(s\)/);
      assert.deepEqual(applies(result), []);
    });

    it("applies nothing when no version is editable", async () => {
      const result = await run(keptListing(), ["--confirm"], {
        versions: { data: [shipped] },
        plan: drift,
        terminal: typing("y"),
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /create the next one in App Store Connect/);
      assert.deepEqual(applies(result), []);
    });

    it("applies nothing on any answer but y", async () => {
      const result = await run(keptListing(), ["--confirm"], {
        plan: drift,
        terminal: typing("N"),
      });
      assert.equal(result.status, 1);
      assert.match(result.stderr, /nothing was changed; only `y` applies/);
      assert.deepEqual(applies(result), []);
    });

    it("changes nothing when the listing matches the store", async () => {
      const result = await run(keptListing(), ["--confirm"], { terminal: typing("y") });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /nothing to change/);
      assert.deepEqual(applies(result), []);
    });

    it("fails, naming asc's report, when asc applied only part of the plan", async () => {
      const partial = { ...applied, applied: false, total: 2, succeeded: 1, failed: 1 };
      const result = await run(keptListing(), ["--confirm"], {
        plan: drift,
        applied: partial,
        terminal: typing("y"),
      });
      assert.equal(result.status, 1);
      assert.match(
        result.stderr,
        /asc applied 1 of 2 localization\(s\), 1 failed; asc's report, when it wrote one, is under \S+\/\.asc/,
      );
    });
  });
});
