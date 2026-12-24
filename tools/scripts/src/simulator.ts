import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import * as z from "zod/mini";

import { git } from "./store/script.ts";

/** The file in a worktree's git directory that lists its simulators, which the Sweep of dw-sdlc reads. */
const ASSIGNMENT = "dw-sdlc-simulators";

const UDID = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i;

/** The `agent-device` commands that take no device: each refuses `--udid`. */
const DEVICELESS = new Set([
  "auth",
  "connect",
  "connection",
  "daemon",
  "disconnect",
  "help",
  "mcp",
  "plugins",
  "proxy",
  "takeover",
  "web",
]);

/** The flags that may stand before the command and take the next argument as their value. */
const VALUE_FLAGS = new Set([
  "--config",
  "--device",
  "--level",
  "--platform",
  "--serial",
  "--session",
  "--state-dir",
  "--udid",
]);

const Devices = z.object({
  devices: z.record(
    z.string(),
    z.array(z.object({ udid: z.string(), name: z.string(), state: z.string() })),
  ),
});

type Device = z.infer<typeof Devices>["devices"][string][number];

/** The flags among `args`: what stands after `--` is text for the command. */
function flagsOf(args: string[]): string[] {
  const end = args.indexOf("--");
  return end === -1 ? args : args.slice(0, end);
}

/** Whether `agent-device <args>` runs on a device: not for help, a version or a host command. */
function takesDevice(args: string[]): boolean {
  if (flagsOf(args).some((arg) => ["--help", "-h", "--version", "-V"].includes(arg))) {
    return false;
  }
  const command = args.find(
    (arg, index) => !arg.startsWith("-") && !VALUE_FLAGS.has(args[index - 1] ?? ""),
  );
  return command !== undefined && !DEVICELESS.has(command);
}

/** The git top level of `root`, and the file that lists the simulators of its worktree. */
function worktreeOf(root: string): { top: string; file: string } {
  const found = git(root, [
    "rev-parse",
    "--path-format=absolute",
    "--show-toplevel",
    "--git-path",
    ASSIGNMENT,
  ]);
  const [top, file] = found.out.split("\n");
  if (!found.ok || top === undefined || file === undefined) {
    throw new Error(`cannot read the git directory of ${root}: ${found.err.trim()}`);
  }
  return { top, file };
}

/** Every simulator of this machine, as `xcrun simctl` names it. */
function simulators(): Device[] {
  const listed = spawnSync("xcrun", ["simctl", "list", "devices", "--json"], { encoding: "utf8" });
  if (listed.error || listed.status !== 0) {
    throw new Error(`cannot list the simulators: ${listed.error?.message ?? listed.stderr.trim()}`);
  }
  return Object.values(Devices.parse(JSON.parse(listed.stdout)).devices).flat();
}

/**
 * The udid of the one simulator the worktree of `root` lists and this machine has, booted. It never
 * takes one for being booted: another worktree may be driving it.
 */
function assignedUdid(root: string): string {
  const { top, file } = worktreeOf(root);
  const listed = existsSync(file) ? readFileSync(file, "utf8").split("\n") : [];
  const udids = new Set(
    listed.map((line) => line.trim().toUpperCase()).filter((l) => UDID.test(l)),
  );
  const mine =
    udids.size === 0 ? [] : simulators().filter((each) => udids.has(each.udid.toUpperCase()));
  const [device, ...others] = mine;
  if (device === undefined) {
    throw new Error(
      [
        "this worktree has no simulator. Create one and record it:",
        `  xcrun simctl create "${basename(top)}" "<device type>" | tee -a "${file}"`,
        "`xcrun simctl list devicetypes` names the device types.",
      ].join("\n"),
    );
  }
  if (others.length > 0) {
    throw new Error(
      [
        "this worktree has several simulators:",
        ...mine.map((each) => `  ${each.udid}  ${each.name}  ${each.state}`),
        `Pass --udid, or leave one in ${file}.`,
      ].join("\n"),
    );
  }
  if (device.state !== "Booted") {
    throw new Error(
      [
        `the simulator ${device.name} of this worktree is not booted. Start it:`,
        `  xcrun simctl bootstatus ${device.udid} -b`,
      ].join("\n"),
    );
  }
  return device.udid;
}

/** `args` with the platform and the simulator `agent-device` is to run them on, ahead of them. */
function onSimulator(root: string, args: string[]): string[] {
  if (!takesDevice(args)) {
    return args;
  }
  // Ahead of the caller's arguments, so a flag of theirs comes later and wins.
  if (flagsOf(args).some((arg) => arg === "--udid" || arg.startsWith("--udid="))) {
    return ["--platform", "ios", ...args];
  }
  return ["--platform", "ios", "--udid", assignedUdid(root), ...args];
}

/**
 * `bascripts simulator <args>`: runs the app's own `agent-device` on the simulator of this
 * worktree and exits with its code. The session stays the one `agent-device` scopes to the worktree.
 */
export function simulator(root: string, args: string[]): number {
  const result = spawnSync(
    join(root, "node_modules", ".bin", "agent-device"),
    onSimulator(root, args),
    { cwd: root, stdio: "inherit" },
  );
  if (result.error) {
    throw new Error(`cannot run \`agent-device\` from node_modules/.bin: ${result.error.message}`);
  }
  return result.status ?? 1;
}
