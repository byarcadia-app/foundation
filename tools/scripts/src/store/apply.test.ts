// Holds `apply.ts` to answers typed by hand, offline: the choice of version, and the flow every
// store script runs, with a script the test supplies and a terminal it types at.

import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { fakeAsc, inProcess, typing } from "#test/store/test-tools.ts";

import { editableVersion, type Mode, readEditableVersion, runFlow, type Script } from "./apply.ts";
import { Refusal } from "./script.ts";

/** A version as `asc versions list` lists it. */
const listed = (id: string, versionString: string, state: string) => ({
  id,
  attributes: { versionString, appVersionState: state, appStoreState: state },
});
const live = listed("live", "1.5.2", "READY_FOR_DISTRIBUTION");

describe("editableVersion", () => {
  it("picks the version being prepared over the live ones", () => {
    const editable = listed("v214", "2.1.4", "PREPARE_FOR_SUBMISSION");
    assert.deepEqual(editableVersion([editable, live]), { version: editable });
  });
  it("never reads a live version as the target, and says to create the version", () => {
    assert.deepEqual(editableVersion([live]), {
      refusal: "no version of the app is editable; create the next one in App Store Connect",
    });
  });
  it("reads the deprecated state when Apple leaves the current one out", () => {
    const rejected = {
      id: "v214",
      attributes: { versionString: "2.1.4", appStoreState: "METADATA_REJECTED" },
    };
    assert.deepEqual(editableVersion([live, rejected]), { version: rejected });
  });
  it("refuses two editable versions rather than pick one", () => {
    const versions = [
      listed("a", "2.1.4", "PREPARE_FOR_SUBMISSION"),
      listed("b", "2.2.0", "REJECTED"),
    ];
    assert.deepEqual(editableVersion(versions), {
      refusal:
        "2 versions are editable (2.1.4, 2.2.0); the listing is for one, and this script will not guess which",
    });
  });
});

describe("readEditableVersion", () => {
  const editable = listed("v214", "2.1.4", "PREPARE_FOR_SUBMISSION");
  it("lists the app's iOS versions and picks the editable one", () => {
    const { asc, calls } = fakeAsc(() => ({ data: [live, editable] }));
    assert.deepEqual(readEditableVersion(asc, "1000000001"), editable);
    assert.deepEqual(calls, [
      "versions list --app 1000000001 --platform IOS --paginate --output json",
    ]);
  });
  it("refuses when no version is editable", () => {
    const { asc } = fakeAsc(() => ({ data: [live] }));
    assert.throws(() => readEditableVersion(asc, "1000000001"), Refusal);
  });
});

describe("runFlow", () => {
  /** What the script supplies; a `version` of null is a script that writes to no version. */
  type Supplied = { findings?: number; drift?: number; refusals?: number; version?: string | null };

  /** A script whose offline checks find `findings` and whose plan holds `drift` and `refusals`, each step logged. */
  function scripted({ findings = 0, drift = 0, refusals = 0, version = "2.1.4" }: Supplied = {}): {
    script: Script;
    steps: string[];
  } {
    const steps: string[] = [];
    const app = { name: "Example", id: "1000000001" };
    const target = version === null ? app : { ...app, version };
    const script: Script = {
      name: "store example",
      shown: "store/example",
      drift: "drifting thing(s)",
      offline: () => {
        steps.push("offline");
        return findings;
      },
      assess: () => {
        steps.push("assess");
        return {
          drift,
          refusals,
          target,
          apply: () => {
            steps.push("apply");
          },
        };
      },
    };
    return { script, steps };
  }

  const plan: Mode = { check: false, confirm: false };
  const check: Mode = { check: true, confirm: false };
  const confirm: Mode = { check: false, confirm: true };

  describe("the plan", () => {
    it("runs the offline checks, then the plan, whatever they find, and asks nothing", async () => {
      const { script, steps } = scripted({ findings: 1, drift: 2, refusals: 1 });
      const terminal = typing();
      const run = await inProcess("store example", () => runFlow(plan, script, terminal));
      assert.equal(run.status, 0, run.stderr);
      assert.deepEqual(steps, ["offline", "assess"]);
      assert.deepEqual(terminal.asked, []);
    });
  });

  describe("--check", () => {
    it("exits 0 when nothing is found, nothing drifts and nothing is refused", async () => {
      const { script, steps } = scripted();
      const run = await inProcess("store example", () => runFlow(check, script, typing()));
      assert.deepEqual(run, { status: 0, stdout: "", stderr: "" });
      assert.deepEqual(steps, ["offline", "assess"]);
    });
    it("exits 1 counting every finding, change and refusal in what it checked", async () => {
      const { script } = scripted({ findings: 1, drift: 2, refusals: 3 });
      const run = await inProcess("store example", () => runFlow(check, script, typing()));
      assert.equal(run.status, 1);
      assert.equal(
        run.stderr,
        "store example — 1 finding(s) and 2 drifting thing(s) and 3 refusal(s) in store/example\n",
      );
    });
    it("exits 1 on drift alone", async () => {
      const { script } = scripted({ drift: 2 });
      const run = await inProcess("store example", () => runFlow(check, script, typing()));
      assert.equal(run.status, 1);
      assert.equal(run.stderr, "store example — 2 drifting thing(s) in store/example\n");
    });
  });

  describe("--confirm", () => {
    it("refuses without a person at the terminal, before the offline checks", async () => {
      const { script, steps } = scripted({ drift: 1 });
      const run = await inProcess("store example", () => runFlow(confirm, script, typing()));
      assert.equal(run.status, 1);
      assert.match(run.stderr, /needs a person at a terminal/);
      assert.deepEqual(steps, []);
    });
    it("applies nothing on a finding, before the plan", async () => {
      const { script, steps } = scripted({ findings: 2, drift: 1 });
      const run = await inProcess("store example", () => runFlow(confirm, script, typing("y")));
      assert.equal(run.status, 1);
      assert.equal(run.stderr, "store example — nothing applied: 2 finding(s)\n");
      assert.deepEqual(steps, ["offline"]);
    });
    it("applies nothing on a refusal, and asks nothing", async () => {
      const { script, steps } = scripted({ drift: 1, refusals: 1 });
      const terminal = typing("y");
      const run = await inProcess("store example", () => runFlow(confirm, script, terminal));
      assert.equal(run.status, 1);
      assert.equal(run.stderr, "store example — nothing applied: 1 refusal(s)\n");
      assert.deepEqual(steps, ["offline", "assess"]);
      assert.deepEqual(terminal.asked, []);
    });
    it("changes nothing when nothing drifts, and asks nothing", async () => {
      const { script, steps } = scripted();
      const terminal = typing("y");
      const run = await inProcess("store example", () => runFlow(confirm, script, terminal));
      assert.deepEqual(run, {
        status: 0,
        stdout: "store example — nothing to change.\n",
        stderr: "",
      });
      assert.deepEqual(steps, ["offline", "assess"]);
      assert.deepEqual(terminal.asked, []);
    });
    it("asks before the first write, naming the changes, the app, its id and the version, and applies on y", async () => {
      const { script, steps } = scripted({ drift: 3 });
      const terminal = typing("y");
      const run = await inProcess("store example", () => runFlow(confirm, script, terminal));
      assert.equal(run.status, 0, run.stderr);
      assert.deepEqual(terminal.asked, [
        'Apply 3 change(s) to "Example" (1000000001) v2.1.4? [y/N] ',
      ]);
      assert.deepEqual(steps, ["offline", "assess", "apply"]);
    });
    it("asks without a version for a script that writes to none", async () => {
      const { script } = scripted({ drift: 1, version: null });
      const terminal = typing("y");
      await inProcess("store example", () => runFlow(confirm, script, terminal));
      assert.deepEqual(terminal.asked, ['Apply 1 change(s) to "Example" (1000000001)? [y/N] ']);
    });
    for (const [name, answer] of [
      ["N", "N"],
      ["an empty answer", ""],
      ["Y", "Y"],
      ["yes", "yes"],
    ]) {
      it(`applies nothing on ${name}`, async () => {
        const { script, steps } = scripted({ drift: 1 });
        const run = await inProcess("store example", () =>
          runFlow(confirm, script, typing(answer)),
        );
        assert.equal(run.status, 1);
        assert.equal(run.stderr, "store example — nothing was changed; only `y` applies\n");
        assert.deepEqual(steps, ["offline", "assess"]);
      });
    }
  });
});
