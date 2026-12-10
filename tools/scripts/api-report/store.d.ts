import * as z from "zod/mini";
/** The app's App Store Connect id: `app` when given, else `eas.json`'s `submit.production.ios.ascAppId` under `root`. */
export declare function appIdOf(app: string | undefined, root: string): string;
export declare const ASC_VERSION = "5.14.1";
/** `asc` failed, refused, or answered what the script cannot read. */
export declare class AscError extends Error {}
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
export declare function spawnAsc(args: string[], cwd?: string): Exit;
/** `asc` through `run`. */
export declare function ascWith(run: Runner): Asc;
/** One price point: its id and the price a customer pays, in cents. */
type Point = {
  id: string;
  cents: number;
  price: string;
};
/** Gives each `asc` request 120 s unless `ASC_TIMEOUT` says otherwise: a page of price points can take longer than asc's default. */
export declare function allowSlowPages(env?: Record<string, string | undefined>): void;
/** A territory's price points, cheapest first. */
export declare function readLadder(asc: Asc, app: string, territory: string): Point[];
/** The price point of `price` in `territory`'s ladder, or the run ends. */
export declare function pointAt(ladder: Point[], territory: string, price: string): Point;
/** Apple's equalized price of `point` in every other territory, in cents, by territory. */
export declare function readEqualized(asc: Asc, point: Point): Map<string, number>;
/** Why the run ends before what it was asked to do; the entry point prints it and exits 1. */
export declare class Refusal extends Error {}
/**
 * Runs `main` as the script `name` and gives the exit code for `process.exitCode`: a `Refusal` or
 * an `AscError` is printed as the script's line and is 1; any other error is a bug, and is thrown
 * with its stack.
 */
export declare function runScript(name: string, main: () => Promise<void>): Promise<0 | 1>;
/** `path` relative to the repo at `root` when it is inside it, as a person reads it. */
export declare function shownPath(root: string, path: string): string;
/**
 * The git top level of `cwd`, the root of the Consumer App whose `store/` a command reads, or a
 * refusal when `cwd` is in no repository.
 */
export declare function repositoryRoot(cwd: string): string;
export type { Asc, Exit, Point, Runner };