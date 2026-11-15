# Releasing

Packages and Tools release the same way: each one that is not private is published from its own
changesets. `.github/workflows/release.yaml` runs on a push to `main` that touches `.changeset/` or
the `package.json` of a Package or a Tool:

1. Pending changesets open or update the `chore(release): version packages` pull request. It bumps
   versions and writes the changelogs, then `vp fmt` formats them. GitHub does not run the quality
   gate on it, because `GITHUB_TOKEN` opened it.
2. Merging it leaves versions that npm does not have yet. The workflow runs `pnpm check`, then
   `pnpm bundle-check` (Metro bundles the packed Packages for iOS) and `pnpm bundle-check:test`.
   If one fails, nothing is packed or published. It then packs those Packages and Tools, publishes
   them with public access, and creates a git tag and a GitHub release for each one. A private
   Package or Tool is never packed.

To see what the next release publishes, without publishing:

```sh
pnpm build
pnpm changeset publish-plan
pnpm changeset pack --out-dir /tmp/release   # the tarballs npm would receive
```

## Writing a changeset

The changelog doubles as the migration guide, so four kinds of change follow a convention, in a
Package and in a Tool alike:

- **A breaking change** to a stable export bumps the major, or the minor while the version is 0.x.
  A caret range stays within one 0.x minor. The changeset opens with a bold **Breaking:** paragraph
  and shows the change in a code block, before and after. A 0.x changelog files it under Minor
  Changes, so that paragraph is what marks it.
- **An export goes away** only after at least one minor in which its doc comment carries
  `@deprecated` and names the replacement. The doc comment reaches the published `.d.ts`. A Consumer
  App that lints with `typescript/no-deprecated` sees each use flagged during that minor.
- **An export of an uninstalled Package** may go away in the minor that replaces it, with no
  `@deprecated` minor before it, while no Consumer App installs that Package (ADR 0006). Once a
  Consumer App installs it, the `@deprecated` rule above holds for it again. The **Breaking:**
  changeset names the export that goes away and its replacement.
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

## The API report

Each Package and Tool that is not private and has a `build` script commits its API report: the
`.d.ts` files its build emits into `dist`, byte for byte, under its `api-report/`. The build emits
the same declarations from the same source, so a review sees each change to the public API as a
diff of that directory. A private one keeps no report, and neither does one with no build.

The Gate's `pnpm api-report --update` step runs after the build. It writes each report from the
build and removes the report of a unit that keeps none. A report that was out of date, or edited by
hand, therefore changes a tracked file, and the Gate fails the step as [Drift](../../GLOSSARY.md)
and names the file: review the diff and commit it. The step also fails when:

- a report differs from the one where HEAD leaves `origin/main`, or is the first of a unit that kept
  none there, and no changeset added or edited since then releases its unit. A `none` bump releases
  nothing.
- a public unit's `peerDependencies` or `peerDependenciesMeta` differ from that commit's, and no
  such changeset releases it. A moved peer reaches every Consumer App that installs the unit, so it
  needs a changeset whether or not the unit keeps a report.
- a reported unit's build emitted no declarations under `dist`. Run `pnpm build`.

The report holds every doc comment, so a new `@deprecated` or `@beta` needs a changeset like any
change to a signature. A bundler's `//#region` comment names a source file, not an export, so the
comparison with `origin/main` skips it: moving an export to another file needs no changeset.

## The npm token

The release publishes with the `NPM_TOKEN` secret, the name every byArcadia repository uses. The
organization's `NPM_TOKEN` reaches this repository, and a repository secret of the same name
overrides it. Without either, the run ends with a notice and publishes nothing; with one, a Package
or Tool version that npm does not have yet is published on the next push to `main`.

To give this repository a token of its own:

1. On npmjs.com, create a granular access token: read and write on the `@byarcadia-app` scope,
   with "Bypass two-factor authentication" checked.
2. Save it: `gh secret set NPM_TOKEN --repo byarcadia-app/foundation`, which prompts for the value.

## Rotating the token

An npm write token lives at most 90 days, and npm
[plans to stop](https://github.blog/changelog/2026-07-08-npm-install-time-security-and-gat-bypass2fa-deprecation/)
2FA-bypass tokens from publishing directly around January 2027. Until the switch below, rotate before the expiry: create a new token,
replace the `NPM_TOKEN` secret, then revoke the old token on npmjs.com.

## Switching to trusted publishing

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
