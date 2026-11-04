# Security policy

## Supported versions

Each Package and Tool is versioned on its own. A security fix ships as a new release of the latest
minor of each public one.

| version                                             | supported |
| --------------------------------------------------- | --------- |
| the latest minor of each `@byarcadia-app/*` release | yes       |
| an older minor                                      | no        |

## Reporting a vulnerability

Never report a vulnerability in a public issue, pull request or comment. Email
**contact@byarcadia.app** with:

- the Package or Tool, and its version;
- what the vulnerability lets someone do;
- the steps or code that reproduce it;
- any logs or screenshots.

A vulnerability in a vendor SDK a Package builds on, such as `react-native-purchases`,
`@sentry/react-native` or `posthog-react-native`, belongs to that vendor: report it there. Report it
here too when a Package makes it reachable.

## What happens next

- An acknowledgment within 48 hours of the report.
- A first assessment within 5 business days.
- A fix or a mitigation plan within 30 days for a confirmed vulnerability.

The reporter hears of each step and agrees the disclosure date with the maintainer.

## Disclosure

Disclosure is coordinated. A reporter:

1. gives the maintainer reasonable time to ship a fix before disclosing;
2. never accesses or modifies another person's data;
3. acts in good faith and avoids disrupting the project and its users.

The fix ships as a release of each affected Package or Tool. Its changelog credits the reporter,
unless they prefer to stay anonymous.

## What the repository guards

- A dependency resolves only after it has been public for seven days, and every one is pinned
  exactly ([ADR 0004](docs/adr/0004-dependencies-wait-seven-days-and-are-pinned-exactly.md)).
- `pnpm audit` runs every week, and a secret scan runs on each push and pull request
  (`.github/workflows/`).
- The release workflow runs the Gate before it packs and publishes anything
  ([Releasing](README.md#releasing)).
