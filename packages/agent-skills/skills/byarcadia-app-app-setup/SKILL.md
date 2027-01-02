---
name: byarcadia-app-app-setup
description: "Set up a new byArcadia Expo app, not one that already runs. Use when the dev starts or scaffolds an app on the stack, or asks what is left after `pnpm new-app`: repository, EAS, Sentry, keys. In an app that already runs, each Package's own skill wires it. Not for the App Store side, which byarcadia-app-release leads."
---

# Set up a new byArcadia app

A new Consumer App is a copy of the Starter, the bare app in `starter/` of
`byarcadia-app/foundation`, made by `pnpm new-app`
([ADR 0022](https://github.com/byarcadia-app/foundation/blob/main/docs/adr/0022-a-new-app-is-copied-from-the-starter.md)).
The copy holds the config, the root layout, the Gate, the git hooks, CI and the agent docs and skills. This skill
covers what a copy cannot: decisions, accounts and keys.

## Who does what

The **dev** decides, owns every account and types every key. The **agent** runs the commands and
edits the app's files. Past `pnpm new-app` itself, whatever creates something outside the machine,
or changes the dev's own settings, waits for the dev's yes.

A secret stays out of the conversation: name the variable and where it goes, and ask only whether it
is in. Leave `.env.local` unread. If the dev pastes a secret anyway, say so and ask them to replace
it.

| step                                                       | dev                                    | agent                                     |
| ---------------------------------------------------------- | -------------------------------------- | ----------------------------------------- |
| 1. name, bundle id, analytics, how the app earns, widgets  | decides                                | asks, with the defaults                   |
| 2. the app                                                 | says yes to the machine's agent config | makes the app and runs its Gate           |
| 3. remote repository                                       | decides the owner, name and visibility | commits, creates, pushes, adds the labels |
| 4. EAS project, and the signing of a widget extension      | runs `eas init` and the first build    | writes the ids into `app.config.ts`       |
| 5. Sentry, PostHog for analytics, RevenueCat for purchases | creates the projects and the token     | names each place                          |
| 6. keys                                                    | types each one                         | names the variable and where it goes      |
| 7. the message and the voice                               | answers what is open, chooses a voice  | fills the message, writes the voices      |
| 8. the look                                                | picks one of three directions          | draws them, records the choice            |
| 9. the rating prompt                                       | nothing                                | files an issue for later                  |

## 1. Decide

Ask for all seven at once:

- **Folder**: where the app goes, outside foundation, a path that does not exist, a relative one
  counted from foundation's root. Its name is lowercase words joined by hyphens, the first opening
  with a letter, and becomes the slug, the URL scheme and the storage keys.
- **Display name**: by default the folder's words with capitals, at most 30 characters.
- **Bundle id**: by default `com.byarcadia.` and the words joined. App Store Connect keeps it for
  good from the first uploaded build.
- **Analytics** or none. An app that promises its users none takes none.
- **How the app earns**, the value of `--payments`, or nothing sold and the option left out:

  | value                 | what the app sells                                              |
  | --------------------- | --------------------------------------------------------------- |
  | `lifetime`            | one Lifetime unlock                                             |
  | `lifetime-rescue`     | a Lifetime unlock, and the same one cheaper as a rescue offer   |
  | `subscription`        | a monthly and an annual plan, the free trial on the annual      |
  | `subscription-rescue` | the same two plans, and a cheaper annual plan as a rescue offer |

  The command takes no other model. It draws no paywall, which is the app's own screen.

- **Widgets**, a **Live Activity**, both or neither: what the app draws on the Home Screen, or on the
  Lock Screen and in the Dynamic Island. `--widgets` and `--live-activity` wire the extension and one
  bare example of each, which the app replaces.

- **A copy in iCloud** or none: whether the person can keep a copy of the app's data in their own iCloud
  and bring it back after a reinstall. `--backup` wires it, off until a screen the app draws asks the
  person. Take it when the app will hold data nobody can write again.

Done when the dev has answered all seven.

## 2. The app

In the dev's clone of foundation, with its dependencies installed:

```bash
pnpm new-app <path> [--name "<display name>"] [--bundle-id <id>] [--analytics] [--payments <value>] [--widgets] [--live-activity] [--backup]
```

It takes the Starter of the last release and names that release. It installs, writes the licence
list, syncs the skills and registers the MCP servers. A refusal writes nothing: report its reason.
On exit 1 it prints each command that did not finish: run them all, with each `INSTALLED_VERSION`
filled in from `node_modules`.
[`tools/new-app/README.md`](https://github.com/byarcadia-app/foundation/blob/main/tools/new-app/README.md)
holds the rest.

The install turns the app's git hooks on: a commit lints and formats the staged files, and a push
runs `pnpm check`, so a red Gate stays on the machine.

From here on, work in the app, by its `AGENTS.md`:

1. `pnpm check` is green.
2. `pnpm exec dw-sdlc setup --dry-run` lists what this machine still needs for the agent, the dev's
   `~/.claude/settings.json` among it. On the dev's yes, run it without `--dry-run`.

## 3. Remote repository

1. Commit what the app holds: `chore: start the app from the Starter`.
2. `gh repo create <owner>/<name> --private --source . --push`, or `--public` if the dev chose that.
3. `gh api -X PATCH repos/<owner>/<name> -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY`,
   so a skip marker quoted in a commit's body cannot stop CI or a release after a squash merge.
4. `gh label create` each label of `docs/agents/triage-labels.md` that `gh label list` lacks.

Done when both runs of that push, the quality gate and the secrets scan, are green (`gh run watch <run-id> --exit-status`
for each).

## 4. EAS project

The dev runs `pnpm dlx eas-cli init` in the app, signed in to their Expo account. `app.config.ts` is
code, which EAS cannot edit: add `extra.eas.projectId` from the command's output, and as `owner`
the account it made the project in. Done when `pnpm dlx eas-cli project:info` names the project.

With `--widgets` or `--live-activity`, read
[`references/widget-signing.md`](references/widget-signing.md) before the first build for a device: the
extension is signed on its own.

With `--backup`, the first build for a device of each variant registers its iCloud container,
`iCloud.<bundle id>`, and assigns it: the dev runs it in their own terminal, signed in to Apple. The
app's `docs/agents/backup.md` holds the screens to draw and the test on an iPhone.

## 5. Sentry, PostHog and RevenueCat

In byArcadia's Sentry, in the EU region, the dev creates a project named after the folder, the
`project` that `app.config.ts` holds (edit that line for another name). They copy its DSN and create
an organization auth token, which uploads source maps. A release build without `SENTRY_AUTH_TOKEN`
fails: until an environment holds the token, set `SENTRY_DISABLE_AUTO_UPLOAD=true` there.

With analytics, the dev creates a PostHog project in the EU region. A project in the US region
takes its host in `src/infra/analytics/index.ts`. They turn on "Discard client IP data" in its
settings. A page of the introduction, the first by default, says that the app counts usage, as
`references/notice.md` of the app's `byarcadia-app-analytics` skill shows.

With `--payments`, the dev creates a RevenueCat project with the entitlement `Pro`, and in it an App
Store app with the bundle id of step 1. The project has a Test Store key, `test_…`, for development
builds, and the App Store app a public key, `appl_…`, for production. The Test Store has products of
its own: the dev creates one there for each row of the table in the app's `docs/agents/payments.md`
and attaches it to the same package, so a development build sells before App Store Connect holds
anything. `references/store-setup.md` of the app's `byarcadia-app-payments` skill walks through the
project. An entitlement of another name goes in `ENTITLEMENT` of `src/infra/payments/payments.ts`.

Done when the dev has the DSN, the token and, for what the app was made with, the PostHog project key
and both RevenueCat keys.

## 6. Keys

The dev copies `.env.example` to `.env.local`, then types each key there and into the EAS
environments of the Expo dashboard:

| variable                      | value                                                                                                                                                | `.env.local` | EAS environments                 | visibility |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | -------------------------------- | ---------- |
| `EXPO_PUBLIC_ENVIRONMENT`     | the environment's name, `development` locally                                                                                                        | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_SENTRY_DSN`      | the DSN                                                                                                                                              | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_POSTHOG_API_KEY` | analytics only: `phc_…`, never a personal `phx_…`                                                                                                    | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_REVENUECAT_KEY`  | `--payments` only: `test_…` locally and in development, `appl_…` in production, never a secret `sk_…`                                                | yes          | development, production          | plaintext  |
| `EXPO_PUBLIC_APP_STORE_ID`    | the digits of the record's Apple ID, left for later: `byarcadia-app-release` sets it with the record. Without it Settings shows no Rate and no Share | yes          | development, preview, production | plaintext  |
| `SENTRY_AUTH_TOKEN`           | the organization auth token                                                                                                                          | no           | preview, production              | secret     |

An `EXPO_PUBLIC_*` key is optional: without it its feature is off, and a preview or production build
on EAS names it in its log. A preview build takes no RevenueCat key and sells nothing: it refuses a
Test Store key, and its bundle id, `<id>.preview`, is no app of RevenueCat. The key of a Package the
app adds later comes with that Package's skill.

Done when the dev says, for each row, that the key is in or left for later.

## 7. The message and the voice

Call `byarcadia-app-copy` to settle the message, `docs/product/message.md`. This comes before the first
screen is drawn, since every screen's words follow from it, and it waits for no account or key.

Done when the dev has approved the file.

## 8. The look

Call `byarcadia-app-design` to choose the app's direction, `docs/design/direction.md`. It starts from
the approved message, and the first Board starts from it.

Done when the file holds the direction the dev picked.

## 9. The rating prompt

The app has no moment to ask for a rating at yet. File an issue in its repository, "Ask for a rating
after the first repeated success", to do once the main action works: install
`@byarcadia-app/store-review` and follow its skill, which holds the rules for the moment.

Done when the issue exists.

## Done

Steps 4 to 8 edit the app after its first push: with `pnpm check` green, they land on a branch
through a pull request, since the app protects `main`. Then go down the table and report each row as
done, or as what is left for the dev, with the exact place or command.

The store side, from the listing proposal on, is `byarcadia-app-release`, once the design is
approved.
