---
name: byarcadia-app-app-setup
description: "@byarcadia-app/agent-skills: start a new byArcadia Expo app with `pnpm new-app`, then take it through what the command leaves open: name and bundle id, analytics or none, how the app earns, widgets and a Live Activity, the remote repository, the EAS project, Sentry, RevenueCat, the keys and the App Store data. Use when the dev starts a new Consumer App, asks to scaffold, bootstrap or set up an app on the byArcadia stack, or asks what is left to do after `pnpm new-app`. Not for an app that already runs the stack: wire one Package there with that Package's skill."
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

| step                                                       | dev                                                                        | agent                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| 1. name, bundle id, analytics, how the app earns, widgets  | decides                                                                    | asks, with the defaults                   |
| 2. the app                                                 | says yes to the machine's agent config                                     | makes the app and runs its Gate           |
| 3. remote repository                                       | decides the owner, name and visibility                                     | commits, creates, pushes, adds the labels |
| 4. EAS project, and the signing of a widget extension      | runs `eas init` and the first build                                        | writes the ids into `app.config.ts`       |
| 5. Sentry, PostHog for analytics, RevenueCat for purchases | creates the projects and the token                                         | names each place                          |
| 6. keys                                                    | types each one                                                             | names the variable and where it goes      |
| 7. App Store data                                          | creates the record, the products and the offerings, signs `asc` in, prices | writes the files, scripts and Gate Steps  |

## 1. Decide

Ask for all six at once:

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

Done when the dev has answered all six.

## 2. The app

In the dev's clone of foundation, with its dependencies installed:

```bash
pnpm new-app <path> [--name "<display name>"] [--bundle-id <id>] [--analytics] [--payments <value>] [--widgets] [--live-activity]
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

With `--widgets` or `--live-activity`, the app holds a second target, `ExpoWidgetsTarget`, which needs
an App ID and a provisioning profile of its own, and an app group it shares with the app. No one
creates them by hand: `app.config.ts` declares the target, and `eas build` makes
[the credentials of an extension](https://docs.expo.dev/build-reference/app-extensions/) and
[registers the app group](https://docs.expo.dev/build-reference/ios-capabilities/#capability-identifiers).
The dev does two things:

- For the first build of each variant for a device, they run
  `pnpm dlx eas-cli build --platform ios --profile <profile>` in their own terminal, sign in to their
  Apple Developer account and say yes to the credentials of both targets. An App Store Connect API key cannot register an app group, so a build
  with `--non-interactive`, or in CI, comes after that one.
- If a build fails because a provisioning profile lacks the App Groups capability, they run it again
  signed in to Apple. The capability belongs to both App IDs, `<id>` and `<id>.ExpoWidgetsTarget`,
  with the group `group.<id>`, where `<id>` is the variant's bundle id.

A simulator build needs none of it.

## 5. Sentry, PostHog and RevenueCat

In byArcadia's Sentry, in the EU region, the dev creates a project named after the folder, the
`project` that `app.config.ts` holds (edit that line for another name). They copy its DSN and create
an organization auth token, which uploads source maps. A release build without `SENTRY_AUTH_TOKEN`
fails: until an environment holds the token, set `SENTRY_DISABLE_AUTO_UPLOAD=true` there.

With analytics, the dev creates a PostHog project in the EU region. A project in the US region
takes its host in `src/infra/analytics/index.ts`.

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

| variable                      | value                                                                                                 | `.env.local` | EAS environments                 | visibility |
| ----------------------------- | ----------------------------------------------------------------------------------------------------- | ------------ | -------------------------------- | ---------- |
| `EXPO_PUBLIC_ENVIRONMENT`     | the environment's name, `development` locally                                                         | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_SENTRY_DSN`      | the DSN                                                                                               | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_POSTHOG_API_KEY` | analytics only: `phc_…`, never a personal `phx_…`                                                     | yes          | development, preview, production | plaintext  |
| `EXPO_PUBLIC_REVENUECAT_KEY`  | `--payments` only: `test_…` locally and in development, `appl_…` in production, never a secret `sk_…` | yes          | development, production          | plaintext  |
| `SENTRY_AUTH_TOKEN`           | the organization auth token                                                                           | no           | preview, production              | secret     |

An `EXPO_PUBLIC_*` key is optional: without it its feature is off, and a preview or production build
on EAS names it in its log. A preview build takes no RevenueCat key and sells nothing: it refuses a
Test Store key, and its bundle id, `<id>.preview`, is no app of RevenueCat. The key of a Package the
app adds later comes with that Package's skill.

Done when the dev says, for each row, that the key is in or left for later.

## 7. App Store data

This step waits for the app's record in App Store Connect, so it may come well after the others.

- The dev creates the record with the bundle id of step 1, and signs the `asc` CLI in with their own
  App Store Connect API key.
- `eas.json` takes the record's Apple ID as `submit.production.ios.ascAppId`.
- `node_modules/@byarcadia-app/scripts/README.md` holds the `store` scripts for `package.json` and
  what each file under `store/` holds. `pnpm store:listing --pull` writes the Listing's fields
  from the record.
- With `--payments`, `docs/agents/payments.md` of the app lists the products, packages and offerings
  it needs. The dev creates the products in App Store Connect, connects RevenueCat to it and fills
  the offerings, by `references/store-setup.md` of the `byarcadia-app-payments` skill, and by its
  `references/lifetime.md` for a Lifetime unlock.
- `store/pricing/prices.json` holds the dev's prices. For a Lifetime unlock it names the product's App
  Store Connect id as `inAppPurchase`, so the prices are the product's and the app stays free.
- `lifetime-rescue` takes a second file, `store/pricing/offer.json`: the cheaper product's id as
  `inAppPurchase`, and `fullPrice` with the `file` of the full price and the `minimumDiscount` the
  offer keeps under it. The scripts README holds the `pricing:check` that checks both files.
- A subscription takes no prices file, since `bascripts store pricing` prices the app or an in-app
  purchase. The dev sets the price of each plan in App Store Connect, the rescue plan's under the
  annual one's.
- Each offline check, `listing:check`, `shots:check` and `pricing:check`, joins `gate.steps` of
  `.ai/agentic.config.json` with the first file it reads.
- `byarcadia-app-store-shots` makes the images `shots:check` reads, once the app's screens are built.

Done when each Step that joined is green in `pnpm check` and, with `--payments`, the dev says that
every row of the table in `docs/agents/payments.md` exists in RevenueCat.

## Done

Steps 4 to 7 edit the app after its first push: with `pnpm check` green, they land on a branch
through a pull request, since the app protects `main`. Then go down the table and report each row as
done, or as what is left for the dev, with the exact place or command.
