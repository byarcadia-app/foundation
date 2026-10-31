# @byarcadia-app/foundation

Open-source building blocks shared by byArcadia's Expo apps, published to npm under the
`@byarcadia-app/*` scope. Each Package lives in `packages/` and is versioned on its own.

## Requirements

Node 24.11 or later and pnpm 12 (the exact version is pinned in `packageManager`). The toolchain is
Vite+: one `vite-plus` dependency brings the formatter, linter, type checker, test runner and
packer, configured in the root `vite.config.ts`.

## Commands

| command                 | what it does                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`            | the Gate, `dw-sdlc gate`: `vp check` (format, lint, type check), `references:setup --check`, test and build, then its Checks |
| `pnpm lint`             | type-aware rules and the type check, anti-slop loaded from source; `lint:fix`                                                |
| `pnpm format`           | format check; `format:fix` writes                                                                                            |
| `pnpm test`             | one test project per Package                                                                                                 |
| `pnpm build`            | `vp pack` per Package: ESM + `.d.ts`, `exports` written, publint checked                                                     |
| `pnpm changeset`        | record a change a Consumer App can observe                                                                                   |
| `pnpm references:sync`  | bring each repository `.ai/references.json` lists to its ref; the sdlc plugin runs the same Sync at session start            |
| `pnpm references:setup` | write the Router, its table from `.ai/references.json` and the ignore rules; `--check` fails when one would change           |

`pnpm install` installs a pre-commit hook that formats, lints and type-checks the staged files.
Vite+ leaves an existing `core.hooksPath` alone, and that setting is shared by every worktree of a
clone, so a clone where another hook manager set it gets no hook until
`git config --unset core.hooksPath && pnpm install`.

## Adding a Package

1. Create `packages/<name>/` with a `package.json` named `@byarcadia-app/<name>`, `"type": "module"`,
   `"sideEffects": false`, `"files": ["dist"]` and `"license": "MIT"`. Add `private: true` while its
   release is not decided yet; the release pipeline skips a private Package.
   Add `"imports": { "#src/*": "./src/*" }`, plus `#test/*` when it has a `test/` directory. Code
   reaches a parent directory as `#src/hooks/use-thing.ts`, never as `../`, and every relative or `#`
   specifier carries its extension; lint enforces both.
2. Add a `tsconfig.json` that extends `../../tsconfig.base.json` and includes `src` and
   `vite.config.ts`. When tests need other options, such as DOM types, make it a solution file that
   references a config for `src` and one that includes only the test files: the type check uses the
   options of the config that includes a file.
3. Add a `vite.config.ts` with `defineProject` from `vite-plus`. Its `pack` spreads `base` from
   `../../pack.base.ts` and sets `entry`; its `test` holds any test setup.
4. Declare React, React Native and native modules as `peerDependencies`; the build refuses to
   bundle anything from `node_modules`.
5. Run `pnpm build` and commit the `exports` the build writes into `package.json`.
6. Add a group and a Primitive for the Package to `.ai/primitives.json`; the `primitives` Check
   fails on a file no Primitive names.

## Releasing

`.github/workflows/release.yaml` runs on every push to `main`:

1. Pending changesets open or update the `chore(release): version packages` pull request. It bumps
   versions and writes the changelogs. GitHub does not run the quality gate on it, because
   `GITHUB_TOKEN` opened it.
2. Merging it leaves Package versions that npm does not have yet. The workflow runs `pnpm check`,
   packs those Packages, publishes them with public access, and creates a git tag and a GitHub
   release for each one. Private Packages are never packed.

To see what the next release publishes, without publishing:

```sh
pnpm build
pnpm changeset publish-plan
pnpm changeset pack --out-dir /tmp/release   # the tarballs npm would receive
```

### Writing a changeset

A change a Consumer App can observe gets a changeset from `pnpm changeset`. The changelog doubles as
the migration guide, so three kinds of change follow a convention:

- **A breaking change** bumps the major, or the minor while the Package is 0.x: a caret range stays
  within one 0.x minor. Its changeset opens with a bold **Breaking:** paragraph and shows the change
  in a code block, before and after. A 0.x changelog files it under Minor Changes, and that
  paragraph is what marks it.
- **An export goes away** only after at least one minor in which its doc comment carries
  `@deprecated` and names the replacement. The doc comment reaches the published `.d.ts`, so
  `typescript/no-deprecated` flags each use in a Consumer App during that minor.
- **An unstable export** carries `@alpha` or `@beta` in its doc comment, and the Package's README
  marks it where it documents the export. It may change or go away in any minor without the
  deprecation step; a breaking change to it still opens with **Breaking:**.

````md
---
"@byarcadia-app/payments": minor
---

**Breaking:** the app configures RevenueCat, and `PaymentsProvider` takes no `apiKey`.

```diff
+ Purchases.configure({ apiKey });
- <PaymentsProvider apiKey={apiKey} entitlementName="Pro">
+ <PaymentsProvider entitlementName="Pro">
```
````

### The npm token

The release publishes with the `NPM_TOKEN` secret, the name every byArcadia repository uses. The
organization's `NPM_TOKEN` reaches this repository, and a repository secret of the same name
overrides it. Without either, the run ends with a notice and publishes nothing; with one, a Package
version that npm does not have yet is published on the next push to `main`.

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
public Package exists on npm:

1. On npmjs.com, in each Package's settings, add a trusted publisher: GitHub Actions, organization
   `byarcadia-app`, repository `foundation`, workflow `release.yaml`.
2. In `release.yaml`, add `id-token: write` to the `publish` job's permissions. Remove
   `NODE_AUTH_TOKEN` and `registry-url` from that job, and the npm token check and its condition on
   the `pack` job.
3. Release once to confirm it works, then delete this repository's `NPM_TOKEN` secret, if it has
   one, revoke the token, and set each Package's publishing access to "Require two-factor authentication and disallow tokens".

npm attaches provenance only to packages published from a public repository. While this repository
is private, trusted publishing works without provenance.

A new Package's first release still needs a token: the trusted publisher lives in the Package's
settings on npmjs.com, which exist only after its first publish.

## License

MIT
