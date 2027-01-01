import { describe, expect, test } from "vite-plus/test";

import { app, calls, fakeClaude, run } from "#test/fixture.ts";

import { SERVERS, register, setup } from "./mcp-setup.ts";
import type { Claude } from "./mcp-setup.ts";

/** A `claude` that knows `known` servers and records every call; `add` answers `addOk`. */
function recorder(known: string[], addOk = true): { claude: Claude; calls: string[][] } {
  const log: string[][] = [];
  const claude: Claude = (args) => {
    log.push(args);
    return args[1] === "get" ? known.includes(args[2] ?? "") : addOk;
  };
  return { claude, calls: log };
}

describe("register", () => {
  test.each([
    { server: SERVERS[0], scope: "local", name: "expo", url: "https://mcp.expo.dev/mcp" },
    { server: SERVERS[1], scope: "user", name: "astro", url: "http://127.0.0.1:8089/mcp" },
  ])("adds an unknown $name in $scope scope over http", ({ server, scope, name, url }) => {
    const { claude, calls: log } = recorder([]);
    expect(register(server, claude)).toBe("registered");
    expect(log.at(-1)).toStrictEqual([
      "mcp",
      "add",
      "--scope",
      scope,
      "--transport",
      "http",
      name,
      url,
    ]);
  });

  test("skips a server already registered and adds nothing", () => {
    const { claude, calls: log } = recorder(["expo"]);
    expect(register(SERVERS[0], claude)).toBe("skipped");
    expect(log.some((args) => args[1] === "add")).toBe(false);
  });

  test("reports a refused add", () => {
    expect(register(SERVERS[1], recorder([], false).claude)).toBe("failed");
  });
});

describe("setup", () => {
  test("tries every server after one fails, and exits 1", () => {
    const { claude, calls: log } = recorder([], false);
    expect(setup(claude, () => {})).toBe(1);
    expect(log.filter((args) => args[1] === "add")).toHaveLength(SERVERS.length);
  });
});

describe("bascripts mcp setup", () => {
  test("registers expo and astro on a clean machine and changes nothing on a second run", () => {
    const root = app();
    const path = fakeClaude(root);

    const first = run(root, ["mcp", "setup"], { path });
    expect(first.stdout).toBe("expo: registered\nastro: registered\n");
    expect(first.status).toBe(0);
    expect(calls(root, "claude").filter((args) => args[1] === "add")).toStrictEqual([
      ["mcp", "add", "--scope", "local", "--transport", "http", "expo", "https://mcp.expo.dev/mcp"],
      [
        "mcp",
        "add",
        "--scope",
        "user",
        "--transport",
        "http",
        "astro",
        "http://127.0.0.1:8089/mcp",
      ],
    ]);

    const second = run(root, ["mcp", "setup"], { path });
    expect(second.stdout).toBe("expo: skipped\nastro: skipped\n");
    expect(second.status).toBe(0);
    expect(calls(root, "claude").filter((args) => args[1] === "add")).toHaveLength(2);
  });

  test("exits 1 when a server is refused, after it tried the rest", () => {
    const root = app();
    const path = fakeClaude(root, { refuseAdd: "expo" });

    const { status, stdout } = run(root, ["mcp", "setup"], { path });
    expect(stdout).toBe("expo: failed\nastro: registered\n");
    expect(status).toBe(1);
  });

  test("exits 1 with a message when claude is not installed", () => {
    const { status, stderr } = run(app(), ["mcp", "setup"], { env: { PATH: "" } });
    expect(stderr).toContain("bascripts: cannot run `claude`");
    expect(status).toBe(1);
  });

  test("takes no arguments", () => {
    const { status, stderr } = run(app(), ["mcp", "setup", "--force"]);
    expect(stderr).toBe(
      "Usage: bascripts mcp setup | skills sync | types | simulator <agent-device arguments> | licences [--check] [--file <path>] [--standard <dir>] | privacy-promises | store listing | store shots | store pricing | store price-levels | store discounts | store shots-export | store status\n",
    );
    expect(status).toBe(2);
  });
});
