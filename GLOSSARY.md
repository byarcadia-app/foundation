# Foundation

Open-source building blocks for byArcadia's Expo apps: Packages that run inside an app, and Tools that build, lint and test one. Each one that is not private ships to npm under the `@byarcadia-app/*` scope; apps live in their own repositories and install them from npm.

## Language

**Package**:
A unit of this repository that runs inside a Consumer App, published to npm as `@byarcadia-app/<name>`.
_Avoid_: library, module, lib

**Tool**:
A unit of this repository that runs on Node while Packages or Consumer Apps are built, linted or tested, never inside an app. A Tool may be published.
_Avoid_: dev package, internal package, utility

**API report**:
The `.d.ts` files a public Package's or Tool's build emits, committed under its `api-report/`. A change to it needs a changeset for that unit.
_Avoid_: API snapshot, type snapshot

**Consumer App**:
A byArcadia Expo app, in its own repository, that installs Packages and Tools from npm.
_Avoid_: client, host app, user

**Source App**:
A byArcadia Expo app whose code a Package is extracted from. It keeps its own copy and need not install the Package.
_Avoid_: reference app, example app, donor app
