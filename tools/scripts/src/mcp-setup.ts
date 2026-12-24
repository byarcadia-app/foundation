import { spawnSync } from "node:child_process";

/** The servers every app of the stack registers with `claude`, each in its scope. */
export const SERVERS = [
  { name: "expo", url: "https://mcp.expo.dev/mcp", scope: "local" },
  // Astro is the maintainer's App Store Optimization app, not a website: it answers only while
  // Astro.app runs with its MCP server switched on, at its default port. One app holds the keywords
  // of every app, so the account registers it once.
  { name: "astro", url: "http://127.0.0.1:8089/mcp", scope: "user" },
] as const;

export type Server = (typeof SERVERS)[number];

/** Runs `claude <args>` and says whether it exited 0. */
export type Claude = (args: string[]) => boolean;

export type Outcome = "registered" | "skipped" | "failed";

function runClaude(args: string[]): boolean {
  const result = spawnSync("claude", args, { stdio: "ignore" });
  if (result.error) {
    throw new Error(`cannot run \`claude\`: ${result.error.message}`);
  }
  return result.status === 0;
}

/** Registers `server` in its scope unless `claude` already knows one by its name. */
export function register(server: Server, claude: Claude): Outcome {
  if (claude(["mcp", "get", server.name])) {
    return "skipped";
  }
  const added = claude([
    "mcp",
    "add",
    "--scope",
    server.scope,
    "--transport",
    "http",
    server.name,
    server.url,
  ]);
  return added ? "registered" : "failed";
}

/** Registers every server, prints a line for each and gives the exit code. */
export function setup(claude: Claude, log: (line: string) => void): 0 | 1 {
  let code: 0 | 1 = 0;
  for (const server of SERVERS) {
    const outcome = register(server, claude);
    log(`${server.name}: ${outcome}`);
    if (outcome === "failed") {
      code = 1;
    }
  }
  return code;
}

/** `bascripts mcp setup`: safe to rerun, since a server `claude` already knows is skipped. */
export function mcpSetup(): number {
  return setup(runClaude, console.log);
}
