---
status: accepted
---

# A Consumer App lets Expo's SDK releases and first-party packages skip the wait

ADR 0004 holds every dependency of a Consumer App to the seven-day wait too: `minimumReleaseAge: 10080`, strict. Three kinds of package skip it, each listed in `minimumReleaseAgeExclude` of the app's `pnpm-workspace.yaml`, and no other:

- `@byarcadia-app/*`, by name. byArcadia publishes it, so a week's wait vets nothing and only holds back its own fixes.
- `dw-sdlc`, by name, every version, pinned exactly. It runs the Gate, and its owner publishes it only through npm trusted publishing.
- One `name@version` entry for each package Expo publishes (`expo`, `expo-*`, `@expo/*`, `babel-preset-expo`) that the install refuses for its age. An SDK's patch line moves faster than the wait: Expo's default template pins patches released days before a scaffold, and a patch can be the one that fixes a build. A comment above the list gives the date the set was resolved, and an entry goes once its version clears the wait on its own.

## Considered options

- **Wait for the template to mature.** The scaffold would start a week late, and every later SDK patch would repeat the wait.
- **Bypass the wait with `--config.minimumReleaseAge=0`.** It lifts the wait for every package in the install, not only these.
- **A bare name or a pattern such as `expo-*` for Expo's packages.** It excludes every future version, so the exception would never end.
- **Pin the newest `dw-sdlc` that clears the wait.** The Gate would run a release behind the one foundation runs, and each fix would wait a week.

## Consequences

- A package Expo does not publish never joins the list. One that fails the wait is pinned to the newest version that clears it within the SDK's range.
- `trustPolicy: no-downgrade` still applies to every excluded version.
- A native module comes through `pnpm expo install`, then is pinned exactly.
- The `dw-sdlc` entry goes if `dw-sdlc` ever publishes another way.
