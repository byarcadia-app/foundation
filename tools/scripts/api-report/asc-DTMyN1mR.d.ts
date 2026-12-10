import * as z from "zod/mini";
declare const ASC_VERSION = "5.14.1";
/** `asc` failed, refused, or answered what the script cannot read. */
declare class AscError extends Error {}
/** How `asc <args>` ended: its exit status and what it printed. */
type Exit = {
  status: number | null;
  stdout: string;
  stderr: string;
};
/** Runs `asc <args>` in `cwd`; one that cannot start throws an `AscError`. */
type Runner = (args: string[], cwd?: string) => Exit;
/** `asc` as the scripts call it, every reply parsed through a schema. */
type Asc = {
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
declare function spawnAsc(args: string[], cwd?: string): Exit;
/** `asc` through `run`. */
declare function ascWith(run: Runner): Asc;
export { Runner as a, Exit as i, Asc as n, ascWith as o, AscError as r, spawnAsc as s, ASC_VERSION as t };