// What a test runs a script with, in process: an `asc` answered by hand, a terminal that types one
// line, and a run of the script's `main` with its console captured.

import { format } from "node:util";

import type { Terminal } from "#src/store/apply.ts";
import { type Asc, ASC_VERSION, ascWith, type Exit } from "#src/store/asc.ts";
import { runScript } from "#src/store/script.ts";

/** How a call ended, typed whole: for a failure, or a reply that is not JSON. */
export const exited = (status: number, stdout = "", stderr = ""): Exit => ({
  status,
  stdout,
  stderr,
});

const isExit = (value: unknown): value is Exit =>
  typeof value === "object" &&
  value !== null &&
  "status" in value &&
  "stdout" in value &&
  "stderr" in value;

/** One call of a fake `asc`: its arguments, and the directory it runs in. */
export type Call = { args: string[]; cwd: string | undefined };

/** The value after `name` in `args`, as asc reads a flag; undefined without the flag. */
export function flagOf(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
}

/**
 * An `asc` answered by hand: `answer` gets each call as one line and as arguments, and gives its JSON
 * reply or an `exited`; `undefined` is exit 64. `--version` answers by itself; `calls` logs each call.
 */
export function fakeAsc(answer: (call: string, run: Call) => Exit | object | undefined): {
  asc: Asc;
  calls: string[];
} {
  const calls: string[] = [];
  const asc = ascWith((args, cwd) => {
    const call = args.join(" ");
    calls.push(call);
    if (call === "--version") {
      return exited(0, `${ASC_VERSION} (commit: unknown, date: unknown)\n`);
    }
    const reply = answer(call, { args, cwd });
    if (reply === undefined) {
      return exited(64);
    }
    return isExit(reply) ? reply : exited(0, `${JSON.stringify(reply)}\n`);
  });
  return { asc, calls };
}

/** A terminal with a person at it who types `line` to every question, each kept in `asked`; with no line, nobody is there. */
export function typing(line?: string): Terminal & { asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    isTTY: () => line !== undefined,
    ask: (question) => {
      asked.push(question);
      return Promise.resolve(line ?? "");
    },
  };
}

/** What a run printed and how it ended, as the entry point would. */
export type Run = { status: 0 | 1; stdout: string; stderr: string };

/** `main`, run as the script `name` with its console captured. */
export async function inProcess(name: string, main: () => Promise<void>): Promise<Run> {
  const out: string[] = [];
  const err: string[] = [];
  const { log, error } = console;
  console.log = (...args: unknown[]) => {
    out.push(format(...args));
  };
  console.error = (...args: unknown[]) => {
    err.push(format(...args));
  };
  try {
    const status = await runScript(name, main);
    return {
      status,
      stdout: out.map((line) => `${line}\n`).join(""),
      stderr: err.map((line) => `${line}\n`).join(""),
    };
  } finally {
    console.log = log;
    console.error = error;
  }
}

/** The root of a Consumer App that is none of the paths a test hands a command, so each shows whole. */
export const NOWHERE = "/nowhere";
