# @byarcadia-app/tool-shared

The code the Tools share: one walker that lists the workspace's units, and one wrapper that runs a
Tool's command. A Tool imports both from here and writes neither again.

The Tool is private and never packed. A Tool that Node runs from `src` imports its `src`, and Node
strips the types. A Tool that packs, such as `locale-keys`, lists it in `devDependencies`, so its
build bundles what it imports.

## The unit walker

`@byarcadia-app/tool-shared/units` reads the `package.json` of the Packages and Tools with the
caller's zod schema ([ADR 0009](../../docs/adr/0009-foundation-parses-with-zod.md)), so each Tool
names only the fields it reads.

- `listUnits(schema, root, groups?)` lists each directory under `packages/` and `tools/`, or under
  the `groups` given, that holds a `package.json`: by group, then by name, as `{ dir, manifest }`.
  `dir` is relative to `root`. A group the repository lacks holds no unit.
- `readManifest(schema, root, dir?)` reads one `package.json`: the root's, or the one in `dir`.
- `parseManifest(schema, file, text)` reads JSON text from elsewhere, such as a commit or a catalogue
  file, and names `file` when it is malformed.

A manifest the schema refuses throws an error that names its file and the bad fields.

## The CLI wrapper

`@byarcadia-app/tool-shared/command` runs a Tool's `src/cli.ts`. The file calls `runCli` with a
`Command`:

```ts
runCli({
  usage: "Usage: pnpm catalog-check",
  parse: noArguments,
  run: () => {
    const problems = checkCatalog(process.cwd());
    for (const problem of problems) {
      console.error(problem);
    }
    return problems.length > 0 ? 1 : 0;
  },
});
```

- `parse` turns the arguments into the options `run` takes. It returns `undefined` to refuse them:
  the wrapper prints `usage` and exits 2. `noArguments` refuses every argument.
- `run` does the work and returns the exit code: 0 when it passes, 1 when it fails.
- An error that `parse` or `run` throws prints its message and exits 1. `errorPrefix` starts that
  line, as `locale-keys: ` does for a command a Consumer App runs.
