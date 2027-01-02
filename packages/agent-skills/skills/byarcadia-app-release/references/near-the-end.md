# Near the end

Steps 7 to 11 of the `byarcadia-app-release` skill, whose table says who does each.

These start once the screens are built, in this order: polish changes screens, the images show them,
and the site describes them.

**7. Polish.** Call the Skill tool for `byarcadia-app-polish`. It covers the app's own words, so the
later steps review only the store's. It returns its list to you: ask the dev which defects become
tickets and which copy rows to apply, through `byarcadia-app-copy`. Done when the pass is, and the
defects the dev picked are fixed.

**8. Listing.** The name, the subtitle and the keywords stay as they are in `store/listing/`. Call
`byarcadia-app-copy` to write the fields still empty in the source language,
and to review the surface "listing" there. Once the dev has decided on its rows, it applies them,
writes what is still empty in the other Locales from the agreed text and reviews them. An app with subscriptions names its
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

**11. Site.** App changes leave claims on the app's site untrue. Ask the dev to run
`/byarcadia-app-website-sync` in the site's repository, which holds how it is done, and to take the
privacy policy first: App Review reads it. Done when the dev says the sync ran on the app as it is
now, each claim it found is corrected on the live site or waived by them, and the privacy policy
matches `store/review/app-privacy.md`.
