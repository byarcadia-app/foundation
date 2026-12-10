// What a test runs a script with, in process: the fake `asc` the `./store/testing` subpath exports, a
// terminal that types one line, and a run of the script's `main` with its console captured.

import { format } from "node:util";

import type { Terminal } from "#src/store/apply.ts";
import { runScript } from "#src/store/script.ts";

export { type Call, exited, fakeAsc, flagOf } from "#src/store/testing.ts";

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
