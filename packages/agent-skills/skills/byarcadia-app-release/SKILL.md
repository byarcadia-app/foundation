---
name: byarcadia-app-release
description: "Lead a byArcadia app from approved design to App Review. Use when its store side can start, to ask what is left before a release, to check the listing before submission, to submit the app or a new version, to start tracking a released app in Applyra, or for App Review notes. Covers the name, the App Store Connect record and the data in `store/`, the listing proposal, price, in-app purchases and App Privacy answers. Not for keyword research or how a released app ranks, which byarcadia-app-keywords does, how the app itself holds up, which byarcadia-app-polish checks, the store images alone, which byarcadia-app-store-shots makes, or a new app's repository and keys: byarcadia-app-app-setup."
---

# From the approved design to App Review

Much of a release needs no code, and some of it waits on Apple or on the dev. So the store side starts
the day the design is approved, beside the code, and the end holds only what needs the finished app.

This skill holds the order, who does each step and what is **permanent**: what Apple keeps for good
once it is done. How a step is done stands in the file of its phase, under [The steps](#the-steps), and
in the skill, doc or command named there: open them when the step comes up. The code, the work on the
site and marketing after the launch are outside it, apart from steps 11 and 15. A step that
needs a page of the site, such as the privacy policy, asks the dev for its address.

## Who does what

- **script**: a command you run. It checks, plans or renders, and at most reads App Store Connect.
- **agent**: you read, write or draft in the repository, and the dev agrees to the result.
- **dev**: a decision, an account, or anything that changes App Store Connect, RevenueCat or EAS.

Submitting, applying a price and creating a record, a product or a build are always the dev's own
hand, also when the dev asks you to do it: a wrong one costs an id, a review or money. Answer such a
request with what is still missing for it, what it changes, what of it is permanent, and the exact
command or page. Put `ASC_READ_ONLY=1` ahead of every command you run that reaches App Store Connect,
`pnpm store:*` included, so that none can write.

The app's own docs on its store win where they say more, such as a command they keep for the dev.

| step                            | script                                 | agent                            | dev                                          | permanent                                       |
| ------------------------------- | -------------------------------------- | -------------------------------- | -------------------------------------------- | ----------------------------------------------- |
| **Once the design is approved** |                                        |                                  |                                              |                                                 |
| 1. research and listing         |                                        | researches, proposes variants    | picks one                                    |                                                 |
| 2. name and record              | checks the listing                     | writes the pick into `store/`    | creates the record, types its id             | the SKU; the bundle id from the first upload on |
| 3. account                      |                                        | names what is open               | signs agreements, tax, bank, trader status   |                                                 |
| 4. in-app purchases             |                                        | lists what to create             | creates them, fills RevenueCat               | each product id; Family Sharing once on         |
| 5. price                        | derives it, checks it, prints the plan | writes the file                  | gives the numbers, applies                   |                                                 |
| 6. App Privacy                  |                                        | drafts the answers from the code | publishes them                               |                                                 |
| **Near the end**                |                                        |                                  |                                              |                                                 |
| 7. polish                       | replays the critical paths             | the pass, the small fixes        | picks the other defects to fix               |                                                 |
| 8. listing, every language      | checks it, prints the plan             | writes it, has it reviewed       | agrees, applies                              |                                                 |
| 9. store images                 | exports, checks, prints the plan       | draws them                       | approves, uploads                            |                                                 |
| 10. review notes                |                                        | writes them                      | pastes them, uploads the product screenshots |                                                 |
| 11. site                        |                                        |                                  | runs the sync; nothing starts it by itself   |                                                 |
| **At submission**               |                                        |                                  |                                              |                                                 |
| 12. build                       | the Gate, the replays                  | says what it holds               | builds, uploads, tries and records it        | the bundle id, if this is the first upload      |
| 13. store status                | reads what is missing                  | sends each finding to its step   |                                              |                                                 |
| 14. by hand                     |                                        | writes the list                  | clicks through it and submits                | a version once it is released                   |
| **Once it is released**         |                                        |                                  |                                              |                                                 |
| 15. tracking                    |                                        | adds the app to Applyra          | says it is in the App Store                  |                                                 |

Before submission the dev can ask for the **listing check** of
[`references/at-submission.md`](references/at-submission.md#the-listing-check).

## Where the app stands

Read the state from its source, not from memory or from an issue's ticks:

- the files under `store/`;
- once the record exists, `pnpm store:status`, for what is missing. A list of what the version misses
  is its answer, though it exits 1; any other message is a refusal to mend first. Only the dev can
  confirm what it lists as "check by hand";
- `pnpm store:listing --check`, `pnpm store:pricing --check` and `pnpm store:shots-sync --check`, for
  what differs between the repository and the store. A rescue offer has a prices file of its own, so
  there the pricing command runs once more, with `--prices store/pricing/offer.json`.

An app that lacks one of these scripts takes its line from
`node_modules/@byarcadia-app/scripts/README.md`, the **scripts README** below. When that README does not
know the command, `@byarcadia-app/scripts` needs a bump first.

"Is it ready for the store?" is a question about the release: these sources answer it. Whether the app
itself holds up is step 7, open until `byarcadia-app-polish` has passed on the code as it is now.

Answer with the open steps in the order of the table. Step 11 is skipped for an app with no site; until
the dev says there is none, list it as open.

| step | who acts next | what is left | permanent |
| ---- | ------------- | ------------ | --------- |

A question ends there. When the dev wants the release led, keep it in one issue of the app's tracker,
the **release issue**, since it takes weeks and several sessions: find it, or open it with the steps
this app needs. Leave out in-app purchases when it sells none. Tick a step with what proves it: a file,
a command's exit, or the dev's word. Tell the dev of a permanent choice before they make it.

**A new version of a released app** starts with the version itself: the dev [creates
it](https://developer.apple.com/help/app-store-connect/update-your-app/create-a-new-version/) in App
Store Connect, and you rename `store/listing/version/<old>/` to the new number with `git mv` and write
what's new. Step 1 is a new app's: a released app takes no listing proposal, and its
fields in `store/listing/` stay as they are unless the dev asks to change them. Of steps 2 to 6 it takes only what changed, and step 15 follows the keywords that did. A change of the
listing gets a note in Applyra on the day it reaches the store, by `byarcadia-app-keywords`.

## The steps

Open the file of a phase when you take one of its steps. For a question about what is left, open it only
for a step the sources above leave in doubt, and read that step's "Done when" alone.

| phase                       | steps    | file                                                                                                |
| --------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| Once the design is approved | 1 to 6   | [`references/design-approved.md`](references/design-approved.md)                                    |
| Near the end                | 7 to 11  | [`references/near-the-end.md`](references/near-the-end.md)                                          |
| At submission               | 12 to 14 | [`references/at-submission.md`](references/at-submission.md), also for a version App Review refused |
| Once it is released         | 15       | [`references/at-submission.md`](references/at-submission.md)                                        |
