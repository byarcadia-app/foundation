# At submission and after the release

Steps 12 to 15 of the `byarcadia-app-release` skill, whose table says who does each, and
[the listing check](#the-listing-check).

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
code once more, and every privacy promise against `app-privacy.md`: one that fails changes in every
place, as in step 6. Done when it exits 0.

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

Done when the dev says it is submitted. Write that in the release issue. If App Review refuses the
version, take what it says to the step it touches, draft the reply for the dev to send, and go on from
there to step 13.

**15. Tracking.** Once the app is in the App Store, add it to Applyra for each of its markets, the
country codes of `store/listing/tracked-keywords.json`, and track there the keywords of each. Follow
there too the competitors of the research in `store/research/` that the dev agrees to. The `applyra` MCP
server does all of it; ask it first what it tracks already. How the app does from then on is a request
to `byarcadia-app-keywords`, which looks at a released app. Done when Applyra tracks every keyword of
the file and each agreed competitor.

## The listing check

When the dev asks for it, before submission. It reports, and the dev decides. Answer for each line
that it holds, or with what differs:

1. The name, subtitle and keyword field of each Locale in `store/listing/` are the pick of the newest
   research file in `store/research/` that holds one. With no such file, say so.
2. `check_metadata` is valid for every Locale.
3. `pnpm bascripts store listing --stats` shows no word repeated across the three fields.
4. `pnpm listing:check` is green.
