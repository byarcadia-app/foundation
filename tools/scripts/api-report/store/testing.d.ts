import { i as Exit, n as Asc } from "../asc-DTMyN1mR.js";
/** How a call ended, typed whole: for a failure, or a reply that is not JSON. */
export declare const exited: (status: number, stdout?: string, stderr?: string) => Exit;
/** One call of a fake `asc`: its arguments, and the directory it runs in. */
export type Call = {
  args: string[];
  cwd: string | undefined;
};
/** The value after `name` in `args`, as asc reads a flag; undefined without the flag. */
export declare function flagOf(args: string[], name: string): string | undefined;
/**
 * An `asc` answered by hand: `answer` gets each call as one line and as arguments, and gives its JSON
 * reply or an `exited`; `undefined` is exit 64. `--version` answers by itself; `calls` logs each call.
 */
export declare function fakeAsc(answer: (call: string, run: Call) => Exit | object | undefined): {
  asc: Asc;
  calls: string[];
};