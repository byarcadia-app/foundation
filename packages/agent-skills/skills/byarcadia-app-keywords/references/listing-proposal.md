# Propose a listing

Part of the `byarcadia-app-keywords` skill. It is for a new app: an app already in the App Store keeps
its listing.

1. **Research** the app's idea in the market of each Locale of `store/listing/listing.json`, which
   also names the brand, by [Research](../SKILL.md#research), or take a record that has those
   Readings and competitors. An app without the file takes it first, by "The brand and the Locales"
   in `references/store-data.md` of the `byarcadia-app-release` skill. With no app repository, ask
   the dev for the Locales and the brand.
2. **Write the drafts.** Three variants of name, subtitle and keyword field in the main language,
   each spending the three as one budget, and differing in which keywords they aim at. Then one draft
   for each other Locale, from the Readings of its own market. The name opens with the brand, each
   word counts once across the three fields, and the words keep to `references/words.md` of the
   `byarcadia-app-copy` skill.
3. **Check for repeats.** `check_metadata` does not see a word repeated across the three fields;
   `pnpm bascripts store listing --stats` does. For drafts that are not in `store/listing/`, point
   `--listing` at a temporary folder that holds them, laid out as "The data" of the scripts README
   says. With no app repository, compare the words yourself.
4. **Score.** Each variant and draft goes through `check_metadata`, then `simulate_metadata`, all on
   the same day and with the same context.
5. **Judge** by coverage and targeting only. Appeal is constant for an app nobody has published, so
   the global score says nothing against a live app. There is no minimum score: a better score never
   beats an honest description of the app. Ignore the remark that nobody searches the brand: the
   name opens with it.
6. **Show the dev** the Readings, the variants and drafts with their scores, and the listing you
   propose for every Locale. The dev picks.
7. **Record** it, by [The record](../SKILL.md#the-record).

The pick then goes into `store/listing/` and to App Store Connect the way every listing does, by the
`byarcadia-app-release` skill.

Done when the dev has picked for every Locale and the record holds the variants, the drafts, the pick
and why.
