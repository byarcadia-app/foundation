# Adding a Tool

A Tool is published only once a Consumer App installs it. Until then it stays private, with
`"private": true` in its `package.json`. When an app installs it, drop `private`, run
`pnpm api-report --update` and commit its report ([The API report](releasing.md#the-api-report)).

A Tool takes the `package.json` fields and `imports`, the `vite.config.ts` and the test layout of
the Package template, `templates/package/`, by hand, with two differences:

1. It lives in `tools/<name>/`. The workspace, the test projects and the `primitives` and
   `comment-budget` Checks cover `tools/` as they cover `packages/`.
2. Its `tsconfig.json` extends `../../tsconfig.node.json`, the Node base: the strictness of
   `tsconfig.base.json` at Node 24's language level, with Node's types. The ES2022 ceiling of
   [ADR 0003](../adr/0003-es2022-is-the-ceiling.md) holds for Packages only, because only Packages run on Hermes.

`oxlint-config` packs its config object and its `./layers` helpers, so it keeps an API report
like any packed Tool.

A Tool that ships a command packs `src/cli.ts`, which opens with `#!/usr/bin/env node`, for Node.
Its `pack` adds `platform: "node"`, `fixedExtension: false`, which keeps the `.js` and `.d.ts`
extensions `api-report` reads, and `exports: { bin: "src/cli.ts", exclude: ["cli"] }`. The build
writes `bin` and marks the file executable, and `exports` names only `package.json`. Its API report
is the `export {}` the entry emits.

The build names the command after the package, so `locale-keys` runs `locale-keys`. A Tool whose
command has another name, such as `@byarcadia-app/scripts` with `bascripts`, gives `bin` as a map,
`bin: { bascripts: "src/cli.ts" }`.

A command Tool that also exports code adds an entry for it and a subpath. `@byarcadia-app/scripts`
packs `entry: { cli: "src/cli.ts", store: "src/store/index.ts" }`. Once `cli` is excluded, the build
names the one entry left `.`, so `customExports` renames that key to `./store` and `.` stays empty.
Its API report then holds the subpath's declarations beside the `export {}` of the command.

A Tool whose code imports Node's built-in modules, such as `anti-slop`, which oxlint loads on Node,
adds `platform: "node"` and `fixedExtension: false` to its `pack` too.

A private Tool that only Foundation runs, such as `api-report`, skips the pack too: it has no
`pack`, `build` script or `exports`, and a root script runs its `src` with Node, which strips the
types.

## The shared code

A Tool with a command, or one that reads the Packages or Tools, lists `@byarcadia-app/tool-shared`
as `workspace:*` in its `devDependencies` and takes from it
([`tool-shared`](../../tools/tool-shared/README.md)):

- Its `src/cli.ts` calls `runCli` with its usage, a `parse` of its arguments and a `run`. The
  wrapper prints the usage with exit code 2 and a thrown error's message with exit code 1.
- A Tool that reads the Packages or Tools lists them with `listUnits` and its own zod schema of
  their `package.json`, never with a `readdirSync` of its own.

A Tool that packs bundles the code it imports from `tool-shared`, so its tarball installs nothing of
it.
