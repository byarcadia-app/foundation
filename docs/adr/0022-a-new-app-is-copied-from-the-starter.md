---
status: accepted
---

# A new app is copied from the Starter, which lives in this repository

A new Consumer App is a copy of `starter/`, a bare app in this repository that passes the Gate: config, CI, the root layout, `infra/`, the database wiring, the Locales, the agent docs and skills, and one empty screen. Without it the last app is the starter in practice: of the 64 config and base files Wordtape was set up with, 45 matched Cardpost's or came close, and each copy also brings what belongs to the app it came from.

The Starter installs the Packages through `workspace:*` and every other dependency from the `catalog`, so it holds no version of its own and a release asks nothing of it. Only a breaking change of a Package it uses does, in the pull request that makes the change. `pnpm new-app <path>` copies the Starter as of the last release, writes the published versions in place of the workspace ones, sets the name and the bundle id, and installs the skills. The `byarcadia-app-app-setup` skill runs it and keeps what needs a decision or an account.

A copied file never gets a fix from here, so the Starter holds wiring and no behaviour: behaviour the next app needs goes into a Package or a Tool (ADR 0013).

## Considered options

- **The last app as the source.** It costs nothing to keep, and each new app starts by removing another app's features, names and workarounds.
- **A repository of its own.** Every release of a Package would need a bump there, and nothing would fail when it falls behind.
- **A published `create-` package.** It adds a release and pinned versions for a command one person runs from a clone of this repository.
- **The skill alone, which says what each file holds.** Prose goes stale unseen until the next setup, while the Starter fails the Gate.
- **A fuller app, with Settings, onboarding and a paywall.** Each app draws those screens anew, so they would be rewritten in every copy and maintained here.

## Consequences

- The Starter changes in a pull request that changes a Package it uses, or when the setup of a new app shows a gap in it, and for no other reason.
- After the first app copied from it, the files that app had to rewrite are counted. If they are more than half, the Starter goes and the skill stays.
- Analytics is an option of `pnpm new-app`, since an app may promise its users that it has none.
- How an app earns is an option too, `--payments`. The RevenueCat wiring is the same in every app that sells, and an app that sells nothing holds none of it. The value decides the products and the offerings to create and what the paywall reads, so it writes those into the app's docs.
- The paywall is no option. Each app draws its own, so a copied one is rewritten in every app, and one that is kept never gets a fix from here. The option ends where the drawing starts: the paywall, the restore row and their messages come from the app, by the `byarcadia-app-payments` skill.
- What an app draws outside itself is two options, `--widgets` and `--live-activity`, since an app may want one without the other. They share one extension target, one app group and one folder. The target, the ids of each build variant and the calls are the same in every app, and a layout breaks in ways no type shows, so the copy holds one bare example of each and a doc of what a layout cannot do. The examples end where the drawing starts too: the app replaces them.
- A copy of the data in the person's iCloud is an option, `--backup`, since it gives the app an entitlement, a container and a line in its privacy policy that an app without data worth a copy does not need. The wiring is the same in every app, and it is off until the person answers. It ends where the drawing starts: the notice or the question, the switch and "Undo" come from the app, and its doc says when each shows.
- `expo-widgets` goes into an app as published. A patch one app needs stays in that app, since a copy would keep it past the release that fixes it.
