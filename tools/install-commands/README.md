# @byarcadia-app/install-commands

The Gate's step that holds a Package's docs to one install rule: an Expo SDK module, an `expo-*`
package, installs with `pnpm expo install`, so its version follows the Consumer App's Expo SDK.
`pnpm add` installs the latest version, which may not match it. The root README's
[Adding a Package](../../README.md#adding-a-package) states the rule.

The Tool is private and never packed: `pnpm install-commands` runs `src/cli.ts` with Node, which
strips the types. It reads the `README.md` of each unit in `packages/*` and `tools/*`, and every
Markdown file under the unit's `skills/`.

## Usage

```sh
pnpm install-commands   # the check the Gate runs
```

The check reads only code: each line of a fenced block, and each inline code span. A command ends
at `&&`, `||`, `;` or `|`, and a fenced line that ends in `\` goes on in the next. A command counts
when it is `pnpm add`, `pnpm i` or `pnpm install`, with or without `--filter` and other options
before it, and names an `expo-*` module. The check prints the file, the line and each module, without
its version. Move each module it names to a `pnpm expo install` line:

```sh
pnpm add @byarcadia-app/store-review
pnpm expo install expo-store-review
```

It takes no argument and writes nothing.
