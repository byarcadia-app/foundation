# @byarcadia-app/new-package

The command a Package starts from. It copies the template, `templates/package/`, into
`packages/<name>/` and adds the template's Primitive to `.ai/primitives.json`, so the copy passes
`pnpm check` before its first edit.
[Adding a Package](../../docs/contributing/adding-a-package.md) says what comes after.

The Tool is private and never packed: `pnpm new-package` runs `src/cli.ts` with Node, which strips
the types. The template sits outside the workspace, so it is never built, tested or released, and
outside the roots of the `primitives` Check. The Gate's format, lint and type check still cover it,
and CI runs the Gate on a copy of it: every Step and Check, with the copy's tests alone and no
`bundle-check`, which leaves a private Package out.

## Usage

```sh
pnpm new-package <name>   # packages/<name>, as @byarcadia-app/<name>
```

The name is lowercase words of letters and digits, joined by single hyphens, the first opening with
a letter, such as `store-review`. The command:

- copies every file of `templates/package/` into `packages/<name>/`, and writes `<name>` in place of
  `package-name` wherever the template holds it;
- adds the group and the Primitive of `templates/package/primitives.json`, renamed the same way, to
  the end of `.ai/primitives.json`; that file stays out of the copy;
- formats both with `vp fmt`.

It refuses a name that `packages/` or `tools/` already holds, since a Package and a Tool share the
`@byarcadia-app` scope, and one the catalogue already lists as a group. A refused name writes
nothing.

The copy is a private Package with one export, `example`, and its test. Its README skeleton holds
the Grateful Me commit and files the code is read from, a Setup in which the app installs and
initializes the vendor SDK, with the peer table and the release-age note, a section for `example`,
Errors and License.

## The template

A file added to `templates/package/` reaches every Package started after it. The template's
`vite.config.ts` and tsconfigs sit two levels below the root, as a Package's do, so each relative
path resolves the same from both. A file that names the Package holds `package-name`, the one word
the command replaces.
