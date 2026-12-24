---
name: byarcadia-app-app-setup
description: "@byarcadia-app/agent-skills: start a new byArcadia Expo app with `pnpm new-app`, then take it through what the command leaves open: name and bundle id, analytics or none, git hooks, the remote repository, the EAS project, Sentry, the keys and the App Store data. Use when the dev starts a new Consumer App, asks to scaffold, bootstrap or set up an app on the byArcadia stack, or asks what is left to do after `pnpm new-app`. Not for an app that already runs the stack: wire one Package there with that Package's skill."
---

# Set up a new byArcadia app

A new Consumer App is a copy of the Starter, the bare app in `starter/` of
`byarcadia-app/foundation`, made by `pnpm new-app`
([ADR 0022](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0022-a-new-app-is-copied-from-the-starter.md)).
The copy holds the config, the root layout, the Gate, CI and the agent docs and skills. This skill
covers what a copy cannot: decisions, accounts and keys.

## Who does what

The **dev** decides, owns every account and types every key. The **agent** runs the commands and
edits the app's files. Past `pnpm new-app` itself, whatever creates something outside the machine,
or changes the dev's own settings, waits for the dev's yes.

A secret stays out of the conversation: name the variable and where it goes, and ask only whether it
is in. Leave `.env.local` unread. If the dev pastes a secret anyway, say so and ask them to replace
it.

| step                                 | dev                                        | agent                                     |
| ------------------------------------ | ------------------------------------------ | ----------------------------------------- |
| 1. name, bundle id, analytics        | decides                                    | asks, with the defaults                   |
| 2. the app                           | says yes to the machine's agent config     | makes the app and runs its Gate           |
| 3. git hooks                         | decides                                    | adds them on a yes                        |
| 4. remote repository                 | decides the owner, name and visibility     | commits, creates, pushes, adds the labels |
| 5. EAS project                       | runs `eas init`                            | writes the ids into `app.config.ts`       |
| 6. Sentry, and PostHog for analytics | creates the projects and the token         | names each place                          |
| 7. keys                              | types each one                             | names the variable and where it goes      |
| 8. App Store data                    | creates the record, signs `asc` in, prices | writes the files, scripts and Gate Steps  |

## 1. Decide

Ask for all four at once:

- **Folder**: where the app goes, outside foundation, a path that does not exist, a relative one
  counted from foundation's root. Its name is lowercase words joined by hyphens, the first opening
  with a letter, and becomes the slug, the URL scheme and the storage keys.
- **Display name**: by default the folder's words with capitals, at most 30 characters.
- **Bundle id**: by default `com.byarcadia.` and the words joined. App Store Connect keeps it for
  good from the first uploaded build.
- **Analytics** or none. An app that promises its users none takes none.

Done when the dev has answered all four.

## 2. The app

In the dev's clone of foundation, with its dependencies installed:

```bash
pnpm new-app <path> [--name "<display name>"] [--bundle-id <id>] [--analytics]
```

It takes the Starter of the last release and names that release. It installs, writes the licence
list, syncs the skills and registers the MCP servers. A refusal writes nothing: report its reason.
On exit 1 it prints each command that did not finish: run them all, with each `INSTALLED_VERSION`
filled in from `node_modules`.
[`tools/new-app/README.md`](https://github.com/byarcadia-app/foundation/blob/main/tools/new-app/README.md)
holds the rest.

From here on, work in the app, by its `AGENTS.md`:

1. `pnpm check` is green.
2. `pnpm exec dw-sdlc setup --dry-run` lists what this machine still needs for the agent, the dev's
   `~/.claude/settings.json` among it. On the dev's yes, run it without `--dry-run`.

## 3. Git hooks

The Starter holds none, so ask. On a yes:

- `pnpm add -D -E husky lint-staged`, and `husky` runs first in the `prepare` script;
- `.husky/pre-commit` runs `pnpm exec lint-staged`, and `.lintstagedrc.js` formats and lints the
  staged files, leaving out what `.oxfmtrc.json` ignores;
- `.husky/pre-push` runs `pnpm check`, so a red Gate stays on the machine.

Done when `pnpm check` is green with the hooks in.

## 4. Remote repository

1. Commit what the app holds: `chore: start the app from the Starter`.
2. `gh repo create <owner>/<name> --private --source . --push`, or `--public` if the dev chose that.
3. `gh label create` each label of `docs/agents/triage-labels.md` that `gh label list` lacks.

Done when the quality gate's run of that push is green (`gh run watch`).

## 5. EAS project

The dev runs `pnpm dlx eas-cli init` in the app, signed in to their Expo account. `app.config.ts` is
code, which EAS cannot edit: add `extra.eas.projectId` from the command's output, and as `owner`
the account it made the project in. Done when `pnpm dlx eas-cli project:info` names the project.

## 6. Sentry, and PostHog

In byArcadia's Sentry, in the EU region, the dev creates a project named after the folder, the
`project` that `app.config.ts` holds (edit that line for another name). They copy its DSN and create
an organization auth token, which uploads source maps. A release build without `SENTRY_AUTH_TOKEN`
fails: until an environment holds the token, set `SENTRY_DISABLE_AUTO_UPLOAD=true` there.

With analytics, the dev creates a PostHog project in the EU region. A project in the US region
takes its host in `src/infra/analytics/index.ts`.

Done when the dev has the DSN, the token and, for analytics, the project key.

## 7. Keys

The dev copies `.env.example` to `.env.local`, then types each key there and into the EAS
environments of the Expo dashboard:

| variable                      | value                                             | `.env.local` | EAS environments                 | visibility |
| ----------------------------- | ------------------------------------------------- | ------------ | -------------------------------- | ---------- |
| `EXPO_PUBLIC_ENVIRONMENT`     | the environment's name, `development` locally     | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_SENTRY_DSN`      | the DSN                                           | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_POSTHOG_API_KEY` | analytics only: `phc_…`, never a personal `phx_…` | yes          | development, preview, production | plaintext  |
| `SENTRY_AUTH_TOKEN`           | the organization auth token                       | no           | preview, production              | secret     |

An `EXPO_PUBLIC_*` key is optional: without it its feature is off, and a preview or production build
on EAS names it in its log. A feature's own key, such as a purchase key, comes with that Package's
skill.

Done when the dev says, for each row, that the key is in or left for later.

## 8. App Store data

This step waits for the app's record in App Store Connect, so it may come well after the others.

- The dev creates the record with the bundle id of step 1, and signs the `asc` CLI in with their own
  App Store Connect API key.
- `eas.json` takes the record's Apple ID as `submit.production.ios.ascAppId`.
- `node_modules/@byarcadia-app/scripts/README.md` holds the `store` scripts for `package.json` and
  what each file under `store/` holds. `pnpm store:listing --pull` writes the Listing's fields
  from the record.
- `store/pricing/prices.json` holds the dev's prices. A free app that sells an in-app purchase names
  it as `inAppPurchase`, so the prices are the purchase's and the app stays free.
- Each offline check, `listing:check`, `shots:check` and `pricing:check`, joins `gate.steps` of
  `.ai/agentic.config.json` with the first file it reads.

Done when each Step that joined is green in `pnpm check`.

## Done

Steps 5 to 8 edit the app after its first push: with `pnpm check` green, they land on a branch
through a pull request, since the app protects `main`. Then go down the table and report each row as
done, or as what is left for the dev, with the exact place or command.
