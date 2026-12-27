---
name: byarcadia-app-release
description: "Lead a byArcadia app from approved design to App Review. Use when its store side can start, to ask what is left before a release, to submit the app or a new version, or for App Review notes. Covers the name, the App Store Connect record and the data in `store/`, keywords, price, in-app purchases and App Privacy answers. Not for how the app itself holds up, which byarcadia-app-polish checks, the store images alone, which byarcadia-app-store-shots makes, or a new app's repository and keys: byarcadia-app-app-setup."
---

# From the approved design to App Review

Much of a release needs no code, and some of it waits on Apple or on the dev. So the store side starts
the day the design is approved, beside the code, and the end holds only what needs the finished app.

This skill holds the order, who does each step and what is **permanent**: what Apple keeps for good
once it is done. How a step is done stands in the skill, doc or command its section names: open that
when the step comes up. The code, the work on the website and marketing after the launch are outside
it, apart from the one look of step 11. A step that needs a page of the website, such as the privacy
policy, asks the dev for its address.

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
| 1. name and record              |                                        | proposes names                   | picks one, creates the record                | the SKU; the bundle id from the first upload on |
| 2. account                      |                                        | names what is open               | signs agreements, tax, bank, trader status   |                                                 |
| 3. keywords                     | checks the listing                     | researches, writes the fields    | agrees                                       |                                                 |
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

Answer with the open steps in the order of the table:

| step | who acts next | what is left | permanent |
| ---- | ------------- | ------------ | --------- |

A question ends there. When the dev wants the release led, keep it in one issue of the app's tracker,
the **release issue**, since it takes weeks and several sessions: find it, or open it with the steps
this app needs. Leave out in-app purchases when it sells none. Tick a step with what proves it: a file,
a command's exit, or the dev's word. Tell the dev of a permanent choice before they make it.

**A new version of a released app** starts with the version itself: the dev [creates
it](https://developer.apple.com/help/app-store-connect/update-your-app/create-a-new-version/) in App
Store Connect, and you rename `store/listing/version/<old>/` to the new number with `git mv` and write
what's new. Of steps 1 to 6 it takes only what changed.

## Once the design is approved

Steps 1 and 2 go first, since the files under `store/` are filled from the record and Apple takes its
time. The price of an in-app purchase waits for step 4. The rest run beside each other.

**1. Name and record.** Propose names that fit Apple's 30 characters and guideline
[2.3.7](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata). A name is only
known to be free once the record takes it, so have a second one agreed. The dev makes the record by
Apple's [add a new
app](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/), with the
bundle id of `app.config.ts`. Then set up `store/` and take the first pull by
[`references/store-data.md`](references/store-data.md). Permanent: the SKU, at once, and the bundle id
once a build is uploaded, so have the dev hold it against `app.config.ts` letter by letter. A record
deleted to start over [gives up its
name](https://developer.apple.com/help/app-store-connect/create-an-app-record/remove-an-app/). Done
when `eas.json` holds the record's id and the first pull is committed.

**2. Account.** For an app that sells anything, the Paid Apps agreement, tax and banking, which
products and prices wait for. For the EU, the [trader
status](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/).
Both belong to the account, so a second app often finds them done. Done when the dev says they are
active.

**3. Keywords.** Research them in the `astro` MCP server, which `pnpm mcp:setup` registers and which
answers while the dev has Astro open. The name, the subtitle and the keyword field of each Locale are
one budget, and each word counts once across them. The files are in "The data" of the scripts README,
the Blocked terms and the statistics in "`bascripts store listing`". Done when every Locale has its
three fields and `pnpm listing:check` is green and a Step of the Gate, by
[`references/store-data.md`](references/store-data.md).

**4. In-app purchases.** `docs/agents/payments.md` of the app lists the products, packages and
offerings. The dev creates the products in App Store Connect, connects RevenueCat to it and fills the
offerings, by `references/store-setup.md` of the `byarcadia-app-payments` skill, and by its
`references/lifetime.md` for a Lifetime unlock. Before the dev creates one, agree on its product id
and its type: Apple [never gives an id out
twice](https://developer.apple.com/help/app-store-connect/reference/in-app-purchases-and-subscriptions/in-app-purchase-information/),
even after the product is deleted. Family Sharing is permanent too, once it is on, and so is the
bundle id when the walkthrough's build is the app's first upload. Done when the dev says that every
row of the doc exists in both places.

**5. Price.** The dev gives the base price and the numbers of the rule, and "`bascripts store
price-levels`" of the scripts README derives the rest. "The prices" in
[`references/store-data.md`](references/store-data.md) says which file holds them, and what a
subscription takes instead. Show the plan of `pnpm store:pricing` and give the command that
applies it. Done when `pnpm store:pricing --check` exits 0 for each prices file, or the dev says the
subscriptions are priced.

**6. App Privacy.** Draft the answers from what leaves the phone, not from what the app is meant to
do: every SDK in `package.json` that sends something, such as error reporting, analytics and
purchases, the app's own requests, and what the vendor says it collects. Write
`store/review/app-privacy.md`: one row per data type, with its purpose, whether it is linked to the
person, whether it is used for tracking, and the `file:line` that sends it. It has to agree with the
app's privacy policy. The dev enters it under App Privacy and
[publishes](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy/).
Answers can be published again, so draft now from the SDKs and the spec, mark a row whose code is not
written yet, and hold them against the code at step 13. Done when the dev has published them.

## Near the end

These start once the screens are built, in this order: polish changes screens, the images show them,
and the site describes them.

**7. Polish.** Call the Skill tool for `byarcadia-app-polish`. It covers the app's own words, so the
later steps review only the store's. It returns its list to you: ask the dev which defects become
tickets and which copy rows to apply, through `byarcadia-app-copy`. Done when the pass is, and the
defects the dev picked are fixed.

**8. Listing.** Call `byarcadia-app-copy` to write the fields still empty in the source language,
and to review the surface "listing" there. Once the dev has decided on its rows, it applies them,
writes the other Locales from the agreed text and reviews them. An app with subscriptions names its
Terms of Use in the description. Show the plan of `pnpm store:listing`. Done when `pnpm
store:listing --check` exits 0.

**9. Store images.** Call `byarcadia-app-store-shots`. Done when `pnpm store:shots-sync --check` exits 0.

**10. Review notes.** A reviewer has a few minutes and no context, and answers a gap with a rejection.
Write `store/review/notes.md`, in English, the text to paste at most 4,000 characters:

- what the app does and for whom, in two sentences;
- the way to each main feature from the first launch, and to what is hard to find: a widget, a
  permission, a state that needs data;
- the sign-in for the reviewer, or that there is none. A password goes into App Store Connect by the
  dev's hand, never into the file;
- what is for sale, where the paywall opens, and where Restore is;
- each outside service and what it gets, in agreement with step 6;
- on a new version, each [new feature by name](https://developer.apple.com/app-store/review/guidelines/#accurate-metadata);
- a link to a recording of the main path on a real iPhone, left open until step 12.

Each in-app purchase needs an App Review screenshot of its own, of the paywall that offers it: take it
on the simulator, and the dev uploads it on the product's page.

Done when every line is true of the built app and the dev has pasted it under App Review Information,
with their contact details, the link aside.

**11. Site.** List this step as open until the dev says the app has no site, and then skip it. App
changes leave claims on a site untrue, and nothing starts a look for them by itself, so ask the dev to
run `/byarcadia-app-website-sync` in the site's repository, the privacy policy first: App Review reads
it, and it has to match `store/review/app-privacy.md`. That skill holds how it is done. Done when the
dev says it ran on the app as it is now, and each claim it found is corrected on the live site or
waived by them.

## At submission

**12. Build.** From `main`, with `pnpm check` green, the version in `app.config.ts` that of the
version in App Store Connect, and the replays of step 7 green on the code as it is now. The dev runs
it, since it signs with their account:

```sh
pnpm dlx eas-cli build --platform ios --profile production --auto-submit
```

"Submit" is EAS's word for the upload: the build lands in [TestFlight, not in App
Review](https://docs.expo.dev/build/automate-submissions/). The dev then installs it from TestFlight
and goes through the main path on their phone, a purchase and a restore included, since no development
build proves the production keys. They record that run and put its link in the notes. Done when the
dev says it works and the notes hold the link.

**13. Store status.** After the dev has attached the build to the version, run `pnpm store:status`.
Take each finding to the step it belongs to; the age rating, the category and the content rights are
the dev's to answer, in the app's App Information. Hold `app-privacy.md` and `notes.md` against the
code once more. Done when it exits 0.

**14. By hand.** Give the dev one numbered list, each line with its page and what to choose, first
what the command lists as "check by hand", then:

1. The countries the app is available in are those the dev wants.
2. Every in-app purchase and subscription is
   [in this version's submission](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/submit-an-in-app-purchase/).
   The first of each type is reviewed only with a version, and one left out leaves an empty paywall.
3. The [release option](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/select-an-app-store-version-release-option/):
   by hand, on approval, or from a date. Propose "by hand" for a first release. A released version is
   permanent: only a newer one replaces it.
4. The preview of the product page looks right in each language.
5. Add for Review, then Submit. Until the release it can be
   [taken back](https://developer.apple.com/help/app-store-connect/manage-submissions-to-app-review/remove-a-submission-from-review/),
   and the review then starts over.

Done when the dev says it is submitted. Write that in the release issue and stop there: the skill ends
at App Review. If App Review refuses the version, take what it says to the step it touches, draft the
reply for the dev to send, and go on from there to step 13.
