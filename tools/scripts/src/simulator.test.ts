import { appendFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vite-plus/test";

import { app, calls, fakeCli, logCalls, run, write } from "#test/fixture.ts";

import { git } from "./store/script.ts";

const MINE = "11111111-1111-4111-8111-111111111111";
const THEIRS = "22222222-2222-4222-8222-222222222222";
const GONE = "33333333-3333-4333-8333-333333333333";

type Device = { udid: string; name: string; state: "Booted" | "Shutdown" };

/** An `xcrun` on the PATH whose `simctl list devices --json` names `devices`. */
function fakeXcrun(root: string, devices: Device[]): string {
  const listed = JSON.stringify({ devices: { "com.apple.CoreSimulator.SimRuntime.iOS": devices } });
  fakeCli(
    root,
    "fake-bin/xcrun",
    [logCalls(root, "xcrun"), `process.stdout.write(${JSON.stringify(listed)});`].join("\n"),
  );
  return join(root, "fake-bin");
}

/** The app's own `agent-device`, which logs its arguments in `root` and exits with `exit`. */
function fakeAgentDevice(root: string, exit = 0): void {
  fakeCli(
    root,
    "node_modules/.bin/agent-device",
    [logCalls(root, "agent-device"), `process.exit(${exit});`].join("\n"),
  );
}

function assignmentFile(tree: string): string {
  const { ok, out, err } = git(tree, [
    "rev-parse",
    "--path-format=absolute",
    "--git-path",
    "dw-sdlc-simulators",
  ]);
  if (!ok) {
    throw new Error(err);
  }
  return out.trim();
}

/** Records `udids` as the simulators of the worktree at `tree`, as the printed command does. */
function assign(tree: string, ...udids: string[]): void {
  appendFileSync(assignmentFile(tree), udids.map((udid) => `${udid}\n`).join(""));
}

function mustGit(tree: string, ...args: string[]): void {
  const { ok, err } = git(tree, args);
  if (!ok) {
    throw new Error(err);
  }
}

/** An app in a git repository, with its `agent-device` and the simulators `devices`. */
function setup(devices: Device[], exit = 0): { root: string; path: string } {
  const root = app();
  mustGit(root, "init", "-q", "-b", "main");
  fakeAgentDevice(root, exit);
  return { root, path: fakeXcrun(root, devices) };
}

const BOOTED: Device = { udid: MINE, name: "mine", state: "Booted" };

describe("bascripts simulator", () => {
  test("names the assigned simulator and passes the arguments and the exit code on", () => {
    const { root, path } = setup([BOOTED], 3);
    assign(root, MINE);

    const { status, stderr } = run(root, ["simulator", "press", "@e4", "--settle"], { path });
    expect(stderr).toBe("");
    expect(status).toBe(3);
    expect(calls(root, "agent-device")).toStrictEqual([
      ["--platform", "ios", "--udid", MINE, "press", "@e4", "--settle"],
    ]);
  });

  test.each([
    [["replay", "flows/first-start.ad"]],
    [["snapshot", "-i"]],
    [["--json", "--session", "scratch", "snapshot"]],
    [["open", "app.example", "--session=scratch", "--relaunch"]],
    [["type", "--", "--udid"]],
  ])("adds the simulator and nothing else before %j", (args) => {
    const { root, path } = setup([BOOTED]);
    assign(root, MINE);

    expect(run(root, ["simulator", ...args], { path }).status).toBe(0);
    expect(calls(root, "agent-device")).toStrictEqual([
      ["--platform", "ios", "--udid", MINE, ...args],
    ]);
  });

  test.each([
    [["snapshot", "--udid", THEIRS]],
    [["snapshot", `--udid=${THEIRS}`]],
    [["--udid", THEIRS, "snapshot"]],
  ])("leaves the caller's udid in %j, with no simulator assigned", (args) => {
    const { root, path } = setup([]);

    expect(run(root, ["simulator", ...args], { path }).status).toBe(0);
    expect(calls(root, "agent-device")).toStrictEqual([["--platform", "ios", ...args]]);
    expect(calls(root, "xcrun")).toStrictEqual([]);
  });

  test.each([[["snapshot", "--udid="]], [["snapshot", "--udid", ""]]])(
    "refuses the empty udid of %j, which agent-device reads as any simulator",
    (args) => {
      const { root, path } = setup([BOOTED]);
      assign(root, MINE);

      const { status, stderr } = run(root, ["simulator", ...args], { path });
      expect(status).toBe(1);
      expect(stderr).toContain("bascripts: --udid is empty");
      expect(calls(root, "agent-device")).toStrictEqual([]);
    },
  );

  test.each([[["--scope", "web", "snapshot"]], [["-s", "help", "snapshot"]]])(
    "adds the simulator to %j, where a flag's value reads as a command with no device",
    (args) => {
      const { root, path } = setup([BOOTED]);
      assign(root, MINE);

      expect(run(root, ["simulator", ...args], { path }).status).toBe(0);
      expect(calls(root, "agent-device")).toStrictEqual([
        ["--platform", "ios", "--udid", MINE, ...args],
      ]);
    },
  );

  test.each([
    [[]],
    [["help", "workflow"]],
    [["--version"]],
    [["press", "--help"]],
    [["daemon", "status"]],
    [["--state-dir", "/tmp/state", "daemon", "status"]],
    [["--json", "--state-dir=/tmp/state", "daemon", "status"]],
    [["mcp"]],
  ])("passes %j, which takes no device, on as it is", (args) => {
    const { root, path } = setup([]);

    expect(run(root, ["simulator", ...args], { path }).status).toBe(0);
    expect(calls(root, "agent-device")).toStrictEqual([args]);
    expect(calls(root, "xcrun")).toStrictEqual([]);
  });

  test.each([
    { recorded: [], case: "no file" },
    { recorded: [GONE], case: "only a deleted one listed" },
  ])("says how to create and record a simulator with $case", ({ recorded }) => {
    const { root, path } = setup([{ udid: THEIRS, name: "theirs", state: "Booted" }]);
    if (recorded.length > 0) {
      assign(root, ...recorded);
    }

    const { status, stderr } = run(root, ["simulator", "snapshot"], { path });
    expect(status).toBe(1);
    expect(stderr).toContain("bascripts: this worktree has no simulator.");
    expect(stderr).toContain(
      `udid=$(xcrun simctl create "${realpathSync(root).split("/").at(-1)}" "<device type>") && echo "$udid" >> "${assignmentFile(root)}"`,
    );
    expect(calls(root, "agent-device")).toStrictEqual([]);
  });

  test("prints the command that starts a simulator that is not booted", () => {
    const { root, path } = setup([
      { udid: MINE, name: "mine", state: "Shutdown" },
      { udid: THEIRS, name: "theirs", state: "Booted" },
    ]);
    assign(root, MINE);

    const { status, stderr } = run(root, ["simulator", "snapshot"], { path });
    expect(status).toBe(1);
    expect(stderr).toContain(`the simulator mine of this worktree is not booted`);
    expect(stderr).toContain(`xcrun simctl bootstatus ${MINE} -b`);
    expect(calls(root, "agent-device")).toStrictEqual([]);
  });

  test("lists the simulators of a worktree that has several, booted or not", () => {
    const { root, path } = setup([BOOTED, { udid: THEIRS, name: "second", state: "Shutdown" }]);
    assign(root, MINE, GONE, THEIRS);

    const { status, stderr } = run(root, ["simulator", "snapshot"], { path });
    expect(status).toBe(1);
    expect(stderr).toContain(`${MINE}  mine  Booted`);
    expect(stderr).toContain(`${THEIRS}  second  Shutdown`);
    expect(stderr).not.toContain(GONE);
    expect(calls(root, "agent-device")).toStrictEqual([]);
  });

  test("takes the one listed simulator that exists, once, though it is listed twice", () => {
    const { root, path } = setup([BOOTED]);
    assign(root, GONE, MINE, MINE);

    expect(run(root, ["simulator", "snapshot"], { path }).status).toBe(0);
    expect(calls(root, "agent-device")[0]?.slice(0, 4)).toStrictEqual([
      "--platform",
      "ios",
      "--udid",
      MINE,
    ]);
  });

  test("gives two worktrees each its own simulator and a third none", () => {
    const { root, path } = setup([]);
    write(root, ".gitignore", "node_modules\nfake-bin\n*.log\n");
    mustGit(root, "add", ".gitignore", "package.json");
    mustGit(root, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "init");
    const trees = ["first", "second", "third"].map((name) => {
      const tree = join(app(), name);
      mustGit(root, "worktree", "add", "-q", "--detach", tree);
      fakeAgentDevice(tree);
      return tree;
    });
    const [first = "", second = "", third = ""] = trees;
    fakeXcrun(root, [BOOTED, { udid: THEIRS, name: "theirs", state: "Booted" }]);
    assign(first, MINE);
    assign(second, THEIRS);

    expect(run(first, ["simulator", "snapshot"], { path }).status).toBe(0);
    expect(run(second, ["simulator", "snapshot"], { path }).status).toBe(0);
    expect(run(third, ["simulator", "snapshot"], { path }).status).toBe(1);
    expect(calls(first, "agent-device")[0]).toContain(MINE);
    expect(calls(second, "agent-device")[0]).toContain(THEIRS);
    expect(calls(third, "agent-device")).toStrictEqual([]);
  });

  test("says so outside a git repository", () => {
    const root = app();
    fakeAgentDevice(root);

    const { status, stderr } = run(root, ["simulator", "snapshot"], {
      path: fakeXcrun(root, [BOOTED]),
    });
    expect(status).toBe(1);
    expect(stderr).toContain("bascripts: cannot read the git directory");
    expect(calls(root, "agent-device")).toStrictEqual([]);
  });

  test("names agent-device when the app does not install it", () => {
    const root = app();
    mustGit(root, "init", "-q");
    const path = fakeXcrun(root, [BOOTED]);
    assign(root, MINE);

    const { status, stderr } = run(root, ["simulator", "snapshot"], { path });
    expect(status).toBe(1);
    expect(stderr).toContain("bascripts: cannot run `agent-device` from node_modules/.bin");
  });
});
