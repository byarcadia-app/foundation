---
status: accepted
---

# The `@sentry/cli` install script stays blocked

`@sentry/react-native` depends on `@sentry/cli`, whose postinstall downloads the sentry-cli binary only when the `@sentry/cli-darwin` optional dependency is missing. `strictDepBuilds` makes an unlisted install script an error, so a Consumer App's `allowBuilds` holds `"@sentry/cli": false`, as foundation's does.

macOS machines and EAS workers install the optional dependency, and the Xcode source map upload uses that binary. The script has nothing to do, and blocking it keeps `pnpm install` from fetching anything at install time.

## Considered options

- **Allow the script.** Each install would reach the network for a binary the optional dependency already brings.

## Consequences

- When the source map upload cannot find sentry-cli, this entry is the first place to look.
