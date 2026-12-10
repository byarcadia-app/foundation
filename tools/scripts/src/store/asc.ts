// Runs the `asc` CLI for every store script, through a runner the script is given: `spawnAsc`, the
// binary on PATH, or a fake a test answers in process. A failure throws an `AscError`; the entry
// point prints it.

import { spawnSync } from "node:child_process";

import * as z from "zod/mini";

// Pinned: asc 5.0.0 removed whole command trees, and Homebrew upgrades on its own.
export const ASC_VERSION = "5.14.1";

/** `asc` failed, refused, or answered what the script cannot read. */
export class AscError extends Error {}

/** How `asc <args>` ended: its exit status and what it printed. */
export type Exit = { status: number | null; stdout: string; stderr: string };
/** Runs `asc <args>` in `cwd`; one that cannot start throws an `AscError`. */
export type Runner = (args: string[], cwd?: string) => Exit;

/** `asc` as the scripts call it, every reply parsed through a schema. */
export type Asc = {
  /** `asc <args> --output json`, parsed through `schema`; a reply of another shape fails the run. */
  json<T>(args: string[], schema: z.ZodMiniType<T>, cwd?: string): T;
  /**
   * `json` for a command whose exit 1 is a verdict, not a failure: `metadata validate` exits 1 on
   * an error it found and still prints its report.
   */
  report<T>(args: string[], schema: z.ZodMiniType<T>): T;
  /** Ends the run unless the `asc` found is the version this script is pinned to. */
  requirePinned(): void;
};

/** The `asc` on PATH. */
export function spawnAsc(args: string[], cwd?: string): Exit {
  const result = spawnSync("asc", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error !== undefined) {
    const reason = "code" in result.error ? String(result.error.code) : result.error.message;
    throw new AscError(`asc could not start (${reason}); install it: brew install asc`);
  }
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function exited(args: string[], { status, stderr }: Exit): AscError {
  return new AscError(`\`asc ${args.join(" ")}\` exited ${status}: ${stderr.trim()}`);
}

function parseReply<T>(args: string[], stdout: string, schema: z.ZodMiniType<T>): T {
  let reply: unknown;
  try {
    reply = JSON.parse(stdout);
  } catch (error) {
    throw new AscError(`\`asc ${args.join(" ")}\` answered what is not JSON: ${String(error)}`);
  }
  const parsed = schema.safeParse(reply);
  if (!parsed.success) {
    throw new AscError(
      `\`asc ${args.join(" ")}\` answered an unexpected shape: ${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data;
}

/** `asc` through `run`. */
export function ascWith(run: Runner): Asc {
  /** `asc <args>`'s stdout, run in `cwd`. */
  const text = (args: string[], cwd?: string): string => {
    const result = run(args, cwd);
    if (result.status !== 0) {
      throw exited(args, result);
    }
    return result.stdout;
  };
  return {
    json: (args, schema, cwd) => parseReply(args, text([...args, "--output", "json"], cwd), schema),
    report: (args, schema) => {
      const full = [...args, "--output", "json"];
      const result = run(full);
      if (result.status === 0) {
        return parseReply(args, result.stdout, schema);
      }
      if (result.status === 1) {
        try {
          return parseReply(args, result.stdout, schema);
        } catch {
          // Not its report, so a failure after all: its stderr says why.
        }
      }
      throw exited(full, result);
    },
    requirePinned: () => {
      const found = text(["--version"]).trim().split(/\s+/)[0];
      if (found !== ASC_VERSION) {
        throw new AscError(
          `asc ${found} found, this script is pinned to ${ASC_VERSION}; read its release notes, then bump ASC_VERSION`,
        );
      }
    },
  };
}
