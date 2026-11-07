# @byarcadia-app/foundation

Open-source building blocks shared by byArcadia's Expo apps, published to npm under the
`@byarcadia-app/*` scope. A Package runs inside an app and lives in `packages/`. A Tool runs on Node
while Packages or apps are built, linted or tested, and lives in `tools/`. Each one is versioned on
its own.

## Requirements

Node 24.11 or later and pnpm 12 (the exact version is pinned in `packageManager`). The toolchain is
Vite+: one `vite-plus` dependency brings the formatter, linter, type checker, test runner and
packer, configured in the root `vite.config.ts`.

## Commands

| command                 | what it does                                                                                                                                                                                                         |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`            | the Gate, `dw-sdlc gate`: `vp check` (format, lint, type check), `references:setup --check`, `skill-sections`, `install-commands`, `adr-consequences`, test, build, `api-report` and `bundle-check`, then its Checks |
| `pnpm lint`             | type-aware rules and the type check, with anti-slop's build; `lint:fix`                                                                                                                                              |
| `pnpm format`           | format check; `format:fix` writes                                                                                                                                                                                    |
| `pnpm test`             | one test project per Package and per Tool                                                                                                                                                                            |
| `pnpm build`            | `vp pack` per Package and per packed Tool: ESM + `.d.ts`, `exports` written, publint checked                                                                                                                         |
| `pnpm changeset`        | record a change a Consumer App can observe; `changeset:version` applies the changesets and formats, as the version pull request does                                                                                 |
| `pnpm api-report`       | each public Package's and Tool's API report matches its build, and a changed one or a moved peer has a changeset; `--update` writes them                                                                             |
| `pnpm bundle-check`     | Metro bundles the packed tarball of every public Package for iOS, in an Expo app that installs `expo` and their peers only; after `pnpm build`                                                                       |
| `pnpm skill-sections`   | each README section a Package's agent skill repeats matches the README; `--update` writes them                                                                                                                       |
| `pnpm install-commands` | a Package's README and skills install each `expo-*` module with `pnpm expo install`, never `pnpm add`                                                                                                                |
| `pnpm adr-consequences` | each bullet of an ADR's Consequences is about one Package, or shared by all of them                                                                                                                                  |
| `pnpm new-package`      | start a Package from the template: `pnpm new-package <name>` copies `templates/package/` into `packages/<name>/` and adds its Primitive                                                                              |
| `pnpm references:sync`  | bring each repository `.ai/references.json` lists to its ref; the sdlc plugin runs the same Sync at session start                                                                                                    |
| `pnpm references:setup` | write the Router, its table from `.ai/references.json` and the ignore rules; `--check` fails when one would change                                                                                                   |

`pnpm install` builds anti-slop and `oxlint-config`'s typed entry. Lint loads both as a Consumer App
does, so they exist before the Gate's build step. It also installs a pre-commit hook that formats,
lints and type-checks the staged files. An edit to an anti-slop rule, or to `oxlint-config`'s
`preset.json`, reaches lint after `pnpm build`.
Vite+ leaves an existing `core.hooksPath` alone, and that setting is shared by every worktree of a
clone, so a clone where another hook manager set it gets no hook until
`git config --unset core.hooksPath && pnpm install`.

## Adding a Package

A Package starts as a copy of the template, `templates/package/`:

```sh
pnpm new-package <name>
```

The copy, `packages/<name>/`, is a private Package named `@byarcadia-app/<name>` that passes
`pnpm check` before its first edit ([`new-package`](tools/new-package/README.md#usage)). It holds
the `package.json` fields, `imports` and `exports` of every Package, a `tsconfig.json` that
references one config for `src` and one for the tests, a `vite.config.ts` whose `pack` spreads
`base` from `../../pack.base.ts`, one test, and a README skeleton. Its group and Primitive go into
`.ai/primitives.json`. CI copies the template and runs the Gate on the copy, so the template stays
one the Gate accepts. From the copy:

1. Replace `example`, its test and its README section with the Package's API. Code reaches a parent
   directory as `#src/hooks/use-thing.ts`, never as `../`, and every relative or `#` specifier
   carries its extension; lint enforces both. A `test/` directory takes a `#test/*` entry in
   `imports`. An option only the tests need, such as DOM types, goes in `tsconfig.test.json`: the
   type check uses the options of the config that includes a file.
2. Fill the README skeleton: what the Package does, the Grateful Me commit and files its code is
   read from, the setup in which the app installs and initializes the vendor SDK (ADR 0007), a
   section per export, and its errors. Open the summary of its Primitive with what the Package does.
3. Declare React, React Native and native modules as `peerDependencies`; the build refuses to
   bundle anything from `node_modules`. Their `devDependencies` take the version the `catalog` of
   `pnpm-workspace.yaml` pins, as `catalog:`. React's and React Native's follow the oldest Expo SDK
   the Packages support ([The versions a Package is tested on](#the-versions-a-package-is-tested-on)).
4. When the Package has a native peer, one that ships native code for iOS or Android, ship its fakes
   as a `./testing` entry: `src/testing/index.ts`, a second `entry` of its `pack`. A Consumer App's
   test config points the peer's name at it, and so does the Package's own. So the entry imports
   only types from the peer: a value import would resolve to the entry itself. It imports no test
   runner either, and the build refuses one as it refuses any undeclared dependency. `payments`
   shows the setup in its README's Testing section. A peer that ships its own test mock, such as
   `react-native-reanimated`, gets no fake: the app's tests swap it for that mock, and the Package's
   README lists what it calls, as `accessibility` does. A peer of plain JavaScript, such as
   `uniwind`, is no native peer and gets no fake either: a fake of the Package's calls alone cannot
   stand in for it, and the Package's README lists what it calls, as `color-scheme` does.
   A `./testing` entry may also hold what the app's tests call directly on Node, as `database`'s
   `openTestDb` does: a `tsconfig.testing.json` checks it with Node's types, and its `pack` keeps
   `node:` imports external.
5. After a change to the entries, run `pnpm build` and commit the `exports` the build writes into
   `package.json`.
6. The Package stays private while its release is not decided; the release pipeline skips a private
   Package. Once it is not, drop `private`, run `pnpm api-report --update` and commit its
   `api-report/` (see [The API report](#the-api-report)). Each of its peers goes into the catalog.
   The Package and `tools/bundle-check` both list it as `catalog:` in their `devDependencies`. So
   the Gate's Metro bundle resolves the version the Package's tests run
   ([`bundle-check`](tools/bundle-check/README.md#the-fixture)).
7. Write its agent skill, `skills/byarcadia-app-<name>/SKILL.md`, and give it a Primitive (see
   [A Package's agent skill](#a-packages-agent-skill)).
8. In its README and skill, install each Expo SDK module, an `expo-*` package, with
   `pnpm expo install`, so its version follows the app's Expo SDK, and every other dependency with
   `pnpm add`. The Gate fails on a `pnpm add` of an `expo-*` module
   ([`install-commands`](tools/install-commands/README.md#usage)).

### The versions a Package is tested on

A Package is tested on what a Consumer App on the oldest supported Expo SDK runs. That SDK is 57.
Its React Native, 0.86, is the floor of every `react-native` peer. The `catalog` of
`pnpm-workspace.yaml` pins `react`, `react-dom`, `react-native` and `react-native-reanimated` at the
exact versions that `bundledNativeModules.json` in SDK 57's `expo` package names. It holds
`@types/react` and `@types/react-dom` on that SDK's React minor, 19.2. It holds `expo`, `expo-blur`,
`expo-router` and `expo-sqlite` on SDK 57. It holds six peers of `ui` or of `heroui-native` on SDK
57 too. `bundledNativeModules.json` pins `react-native-keyboard-controller`, `react-native-svg` and
`react-native-worklets` exactly, and the catalog takes those versions. `bundledNativeModules.json`
names a `~` range for `react-native-gesture-handler`, `react-native-safe-area-context` and
`react-native-screens`, and the catalog takes a version within it.

A unit that lists one of the sixteen in its `devDependencies` takes it as `catalog:`, whether or not
it has a `react-native` peer. `pnpm pack` writes the concrete version into the packed
`package.json`. `tools/bundle-check`'s `catalog.test.ts` fails when a `package.json` pins a
dependency the catalog holds instead of taking it as `catalog:`, and when a catalog version lies
outside a `peerDependencies` range of a Package or Tool that names it.

The tests run on that React. Where a Package's tests swap React Native or Reanimated for a
stand-in under `test/`, the pinned version reaches the type check only, through the declarations
it ships.

Dependabot never moves `react`, `react-dom`, `react-native` or `react-native-reanimated`
(`.github/dependabot.yml`). It moves the two type packages by a patch only. Of the six peers, it
moves only the three with a `~` range, and by a patch only. It never moves the four Expo modules.
SDK 58 publishes with trust evidence from 2026-09-29, and `trustPolicy: no-downgrade` refuses each
SDK 57 patch published without it after that date. A patch of one moves by hand, with the owner's
yes on an exact `trustPolicyExclude` entry. `catalog.test.ts` fails when a rule for one of the
sixteen differs from these.

When the oldest supported SDK changes, one change moves the sixteen in the catalog to the new SDK's
versions. The same change raises each `react-native` peer to that SDK's React Native. A peer range
that drops a version is breaking, so each Package it moves takes a changeset
([Writing a changeset](#writing-a-changeset)).

`@sentry/react-native` is the one exception to the oldest SDK's versions. SDK 57's
`bundledNativeModules.json` names `~7.11.0`, but `error-reporting` needs Sentry 8 and peers on
`^8.0.0`. The catalog holds a Sentry 8, so the tests run on the major the peer names, ahead of SDK
57's pin. A Consumer App lists `@sentry/react-native` under `expo.install.exclude`, so Expo's
version check leaves it alone ([`error-reporting`'s Setup](packages/error-reporting/README.md#setup)).
Dependabot moves it within its major only. A new major moves by hand, with the peer.

### A Package's agent skill

A Package ships an agent skill for the coding agent of a Consumer App that installs it, inside its
tarball, so the skill matches the installed version; `payments` ships the first.
`skills/<skill>/SKILL.md` is where the `skills` CLI's `experimental_sync` and TanStack Intent look
for one in `node_modules`. The skill is named `byarcadia-app-<name>`, after the Package, so its name
stays apart from the app's own skills. It says:

- when to reach for the Package, and when to call the vendor SDK directly;
- how to set it up in an Expo Router app, where the app owns the SDK and its init (ADR 0007);
- which of its errors the app reports and which it shows, and how each becomes a message;
- how to migrate between versions: by the **Breaking:** entries of `CHANGELOG.md`, which `files`
  ships beside it.

The parts that repeat the README are copies of README sections that `.ai/primitives.json` points
to, between markers that `pnpm skill-sections --update` fills; the Gate fails when one differs
from the README ([its README](tools/skill-sections/README.md#usage)). Edit the README, never the
copy. The `payments` skill is the example to follow.

## Adding a Tool

A Tool takes the `package.json` fields and `imports`, the `vite.config.ts` and the test layout of
the Package template, `templates/package/`, by hand, with two differences:

1. It lives in `tools/<name>/`. The workspace, the test projects and the `primitives` and
   `comment-budget` Checks cover `tools/` as they cover `packages/`.
2. Its `tsconfig.json` extends `../../tsconfig.node.json`, the Node base: the strictness of
   `tsconfig.base.json` at Node 24's language level, with Node's types. The ES2022 ceiling of
   ADR 0003 holds for Packages only, because only Packages run on Hermes.

A Tool that ships only a data file has nothing to pack: `tsconfig` and `oxfmt-config` ship JSON,
and `pnpm-config` ships YAML. It has no `build` script and no `pack` block. Its `files` and
`exports` name the file, and `pnpm exec publint run tools/<name>` checks what npm would serve,
since `pnpm build` skips it.
`oxlint-config` ships a JSON file too, beside a typed entry its build packs, so it keeps an API
report like any packed Tool.

A Tool that ships a command, such as `native-fingerprint` or `route-types`, packs `src/cli.ts`,
which opens with `#!/usr/bin/env node`, for Node. Its `pack` adds `platform: "node"`,
`fixedExtension: false`, which keeps the `.js` and `.d.ts` extensions `api-report` reads, and
`exports: { bin: "src/cli.ts", exclude: ["cli"] }`. The build writes `bin` and marks the file
executable, and `exports` names only `package.json`. Its API report is the `export {}` the entry
emits.

A Tool whose code imports Node's built-in modules, such as `anti-slop`, which oxlint loads on Node,
adds `platform: "node"` and `fixedExtension: false` to its `pack` too.

A private Tool that only Foundation runs, such as `api-report`, skips the pack too: it has no
`pack`, `build` script or `exports`, and a root script runs its `src` with Node, which strips the
types.

## Releasing

Packages and Tools release the same way: each one that is not private is published from its own
changesets. `.github/workflows/release.yaml` runs on every push to `main`:

1. Pending changesets open or update the `chore(release): version packages` pull request. It bumps
   versions and writes the changelogs, then `vp fmt` formats them. GitHub does not run the quality
   gate on it, because `GITHUB_TOKEN` opened it.
2. Merging it leaves versions that npm does not have yet. The workflow runs `pnpm check`, packs
   those Packages and Tools, publishes them with public access, and creates a git tag and a GitHub
   release for each one. A private Package or Tool is never packed.

To see what the next release publishes, without publishing:

```sh
pnpm build
pnpm changeset publish-plan
pnpm changeset pack --out-dir /tmp/release   # the tarballs npm would receive
```

### Writing a changeset

The changelog doubles as the migration guide, so four kinds of change follow a convention, in a
Package and in a Tool alike:

- **A breaking change** to a stable export bumps the major, or the minor while the version is 0.x.
  A caret range stays within one 0.x minor. The changeset opens with a bold **Breaking:** paragraph
  and shows the change in a code block, before and after. A 0.x changelog files it under Minor
  Changes, so that paragraph is what marks it.
- **An export goes away** only after at least one minor in which its doc comment carries
  `@deprecated` and names the replacement. The doc comment reaches the published `.d.ts`. A Consumer
  App that lints with `typescript/no-deprecated` sees each use flagged during that minor.
- **An unstable export** carries `@alpha` or `@beta` in its doc comment. The README labels it
  `alpha` or `beta` where it documents the export. It may break in any minor, with no deprecation
  step. Its changeset still opens with **Breaking:**.
- **A peer range that drops a version it accepted** is a breaking change too: a Consumer App on
  that version has to move it with the unit. anti-slop's exact `oxlint` peer drops one on every
  move (ADR 0008).

A breaking changeset looks like this:

````md
---
"@byarcadia-app/<name>": minor
---

**Breaking:** `useThing` takes one options object in place of positional arguments.

```diff
- useThing(id, true);
+ useThing({ id, refresh: true });
```
````

### The API report

Each Package and Tool that is not private and has a `build` script commits its API report: the
`.d.ts` files its build emits into `dist`, byte for byte, under its `api-report/`. The build emits
the same declarations from the same source, so a review sees each change to the public API as a
diff of that directory. A private one keeps no report, and neither does one with no build, such as
`tsconfig`, which ships a JSON file.

The Gate's `pnpm api-report` step runs after the build and fails when:

- a report differs from what the build emits. Run `pnpm build && pnpm api-report --update`, review
  the diff and commit it.
- a report differs from the one where HEAD leaves `origin/main`, or is the first of a unit that kept
  none there, and no changeset added or edited since then releases its unit. A `none` bump releases
  nothing.
- a public unit's `peerDependencies` or `peerDependenciesMeta` differ from that commit's, and no
  such changeset releases it. A moved peer reaches every Consumer App that installs the unit, so it
  needs a changeset whether or not the unit keeps a report.
- a unit that keeps no report has one. `pnpm api-report --update` removes it.

The report holds every doc comment, so a new `@deprecated` or `@beta` needs a changeset like any
change to a signature. A bundler's `//#region` comment names a source file, not an export, so the
comparison with `origin/main` skips it: moving an export to another file needs no changeset.

### The npm token

The release publishes with the `NPM_TOKEN` secret, the name every byArcadia repository uses. The
organization's `NPM_TOKEN` reaches this repository, and a repository secret of the same name
overrides it. Without either, the run ends with a notice and publishes nothing; with one, a Package
or Tool version that npm does not have yet is published on the next push to `main`.

To give this repository a token of its own:

1. On npmjs.com, create a granular access token: read and write on the `@byarcadia-app` scope,
   with "Bypass two-factor authentication" checked.
2. Save it: `gh secret set NPM_TOKEN --repo byarcadia-app/foundation`, which prompts for the value.

### Rotating the token

An npm write token lives at most 90 days, and npm
[plans to stop](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/)
2FA-bypass tokens from publishing directly around January 2027. Until the switch below, rotate before the expiry: create a new token,
replace the `NPM_TOKEN` secret, then revoke the old token on npmjs.com.

### Switching to trusted publishing

Trusted publishing replaces the token with a short-lived OIDC credential. Set it up once every
public Package and Tool exists on npm:

1. On npmjs.com, in the settings of each one, add a trusted publisher: GitHub Actions, organization
   `byarcadia-app`, repository `foundation`, workflow `release.yaml`.
2. In `release.yaml`, add `id-token: write` to the `publish` job's permissions. Remove
   `NODE_AUTH_TOKEN` and `registry-url` from that job, and the npm token check and its condition on
   the `pack` job.
3. Release once to confirm it works, then delete this repository's `NPM_TOKEN` secret, if it has
   one, revoke the token, and set the publishing access of each one to "Require two-factor authentication and disallow tokens".

npm attaches provenance only to packages published from a public repository. While this repository
is private, trusted publishing works without provenance.

A new Package or Tool still needs a token for its first release: the trusted publisher lives in its
settings on npmjs.com, which exist only after its first publish.

## Contributing

[`CONTRIBUTING.md`](CONTRIBUTING.md) says how to propose a change, how to set up the repository and
what a pull request carries. Report a vulnerability privately, as [`SECURITY.md`](SECURITY.md) says,
never in a public issue. Everyone who takes part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
A new issue starts from one of the [issue templates](.github/ISSUE_TEMPLATE/).

## License

MIT
