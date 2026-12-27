# Foundation

Open-source building blocks for byArcadia's Expo apps: Packages that run inside an app, and Tools that build, lint and test one. Each one that is not private ships to npm under the `@byarcadia-app/*` scope; apps live in their own repositories and install them from npm.

## Language

**Package**:
A unit of this repository that runs inside a Consumer App, published to npm as `@byarcadia-app/<name>`.
_Avoid_: library, module, lib

**Tool**:
A unit of this repository that runs on Node, never inside an app, to set up, build, lint, test or release a Consumer App or a Package. A Tool may be published.
_Avoid_: dev package, internal package, utility

**API report**:
The `.d.ts` files a public Package's or Tool's build emits, committed under its `api-report/`. A change to it needs a changeset for that unit.
_Avoid_: API snapshot, type snapshot

**Consumer App**:
A byArcadia Expo app, in its own repository, that installs Packages and Tools from npm.
_Avoid_: client, host app, user

**Package skill**:
The agent skill `byarcadia-app-<name>` a Package ships in its tarball under `skills/`, for the coding agent of a Consumer App, so it describes the version installed.
_Avoid_: package docs, agent docs, the Package's agent skill

**Topic file**:
The part of a Package skill that covers one task of the app and the exports it uses; the README of its Package links to it.
_Avoid_: reference, package docs

**Layer**:
One top-level folder of a Consumer App's `src/`, such as `infra/` or `modules/`, that imports only from the Layers below it. `docs/adr/0012-consumer-apps-lay-out-src-in-layers.md` lists the eight, their direction and where a file goes.
_Avoid_: tier, slice, level

**Package candidate**:
A module of a Consumer App built the way a Package is, entered through its `index.ts` and importing nothing of the app, until it moves into a Package.
_Avoid_: shared module, internal package

**Source App**:
The byArcadia Expo app whose code Packages and Tools are extracted from: Daylight Arc, a private repository. A README names its commit as plain text, without a link. Once a unit is released, it removes its own copy and installs the unit.
_Avoid_: reference app, example app, donor app

**Starter**:
The bare Consumer App under `starter/` that a new app is copied from: config, CI, the root layout, `infra/`, the database wiring, the Locales, the agent docs and one empty screen. It is private, installs the Packages from the workspace and holds no feature.
_Avoid_: example app, template, skeleton, boilerplate

**Gate**:
The command `pnpm check`, `dw-sdlc gate`, that CI runs on every pull request. Its Steps run in order and the first failure stops it; its Checks then judge the tree. The `gate` key of `.ai/agentic.config.json` declares it, and `docs/contributing/commands.md` lists both.
_Avoid_: CI, quality gate, lint

**Step**:
One command of the Gate that runs a tool over the tree, such as `vp check`, the build or `api-report`.
_Avoid_: stage, job

**Check**:
One judgement of the Gate that reads the tree and the docs after the Steps ran, such as `markdown-refs` or `primitives`.
_Avoid_: rule, validation

**Drift**:
The failure of a Step that creates, changes or deletes a file git tracks or would track. The fix is to commit what the Step wrote, such as the `exports` that `pnpm build` writes into a `package.json`.
_Avoid_: dirty tree, stale output

**Primitive**:
An entry of `.ai/primitives.json` that names a Package, hook, rule or helper, the code it covers and the docs that explain it. Every file under `packages/`, `tools/` and `starter/` but the tests belongs to one, and a Package's Primitives link the ADRs whose Consequences name it.
_Avoid_: component, feature, module

**Message**:
What a Consumer App says about itself and the voice it says it in, in its `docs/product/message.md`, approved once by the dev. Every text a person reads is written and reviewed by it.
_Avoid_: positioning, tagline, brand guidelines, tone guide

**Direction**:
The one idea a Consumer App's look comes from, with the ground, accent, type, layout, introduction and motif it decides, in its `docs/design/direction.md`. The dev picks it from three before the first Board.
_Avoid_: theme, style, palette, art direction

**Screen State**:
What a screen shows in place of its content, under one name on the Board, in the spec and in code: loading, empty, no results, failed, offline, no permission, working or locked.
_Avoid_: placeholder, empty view, error page

**Lifetime unlock**:
A one-time purchase that grants the app's entitlement with no end date. A purchase that is used up, such as a pack of credits, is not one.
_Avoid_: one-time payment, non-consumable, forever plan

**Rescue offer**:
A cheaper plan, from an offering of its own, that a Consumer App shows a person who did not buy from the main paywall.
_Avoid_: win-back, discount offer
