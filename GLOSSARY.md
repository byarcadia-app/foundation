# Foundation

Open-source building blocks shared by byArcadia's Expo apps. Each one ships to npm under the `@byarcadia-app/*` scope; apps live in their own repositories and install them from npm.

## Language

**Package**:
A unit of this repository meant for npm as `@byarcadia-app/<name>`, for Consumer Apps to install; it stays private until its first release.
_Avoid_: library, module, lib

**Tool**:
An internal unit of this repository that supports building, linting or testing Packages and is never published.
_Avoid_: dev package, internal package, utility

**Consumer App**:
A byArcadia Expo app, in its own repository, that installs Packages from npm.
_Avoid_: client, host app, user
