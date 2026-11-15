import { expect, test, vi } from "vite-plus/test";

import { exitCodeOf, noArguments } from "./command.ts";
import type { Command } from "./command.ts";

/** What `exitCodeOf` returns, and the lines it prints to stderr. */
function exit<Options>(command: Command<Options>, args: string[]): [number, string[]] {
  const printed: string[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((line: string) => {
    printed.push(line);
  });
  try {
    return [exitCodeOf(command, args), printed];
  } finally {
    spy.mockRestore();
  }
}

const echo: Command<string> = {
  usage: "Usage: echo <word>",
  parse: (args) => (args.length === 1 ? args[0] : undefined),
  run: (word) => (word === "fail" ? 1 : 0),
};

test("returns what run returns on the options parse reads", () => {
  expect(exit(echo, ["pass"])).toEqual([0, []]);
  expect(exit(echo, ["fail"])).toEqual([1, []]);
});

test("arguments parse refuses print the usage and exit 2, before run", () => {
  const run = vi.fn(() => 0);

  expect(exit({ ...echo, run }, ["a", "b"])).toEqual([2, ["Usage: echo <word>"]]);
  expect(run).not.toHaveBeenCalled();
});

test("a thrown error prints its message, after the prefix, and exits 1", () => {
  const thrower: Command<string> = {
    ...echo,
    run: () => {
      throw new Error("no repository here");
    },
  };

  expect(exit(thrower, ["a"])).toEqual([1, ["no repository here"]]);
  expect(exit({ ...thrower, errorPrefix: "echo: " }, ["a"])).toEqual([
    1,
    ["echo: no repository here"],
  ]);
});

test("noArguments takes only an empty list", () => {
  expect(noArguments([])).toEqual([]);
  expect(noArguments(["--fix"])).toBeUndefined();
});
