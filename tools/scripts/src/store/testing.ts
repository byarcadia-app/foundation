// The public surface of `@byarcadia-app/scripts/store/testing`: an `asc` answered by hand, so an
// app's tests of its own store scripts run without the real `asc`.

import { type Asc, ASC_VERSION, ascWith, type Exit } from "./asc.ts";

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
  (typeof value.status === "number" || value.status === null) &&
  "stdout" in value &&
  typeof value.stdout === "string" &&
  "stderr" in value &&
  typeof value.stderr === "string";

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
