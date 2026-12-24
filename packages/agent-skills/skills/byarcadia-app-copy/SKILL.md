---
name: byarcadia-app-copy
description: "@byarcadia-app/agent-skills: review the words of a byArcadia app in every language it ships, one agent per Locale, and answer with one table of proposals per language. Use when the dev asks to review the app's texts or translations, its App Store listing or the words on its store images; when they ask whether a text promises what the app does not do; or when another skill needs the words checked before a store build or an upload. Not for wiring i18next or adding a plural key: that is byarcadia-app-i18n."
---

# Review an app's words

The review reads, and the dev decides. Until the dev agrees to a row, every file stays as it is. The
answer is one table per language.

## 1. Collect the texts

Take the surfaces the dev or the calling skill names; with none named, take each one the app has.

| surface      | its texts                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| app          | the bundles, `src/localization/<language>/*.json`; the app's name and the permission texts in the app config, and the files its `locales` names; the texts of widgets and notifications; a text written straight into a component               |
| listing      | `store/listing/app-info/<locale>.json` and `store/listing/version/<version>/<locale>.json`                                                                                                                                                      |
| store images | the words of each Locale in the store Board, `docs/design/boards/store/Shots.dc.html`, and the images in `store/shots/<locale>/`, which show the line breaks. A dev who hands over images alone, or an app with no Board: the images themselves |

An app with another layout keeps the same texts elsewhere: find them there.

A text is one key, one field, or one caption or other string an image shows. A store image also
draws screens of the app: each string on them counts, and a defect in one names the bundle's key
too, since both change. Words of the Board that no image shows are left out. A text with one form
for every language, such as the app's name, belongs to the source language alone.

Then settle three things from the files:

- **The Locales**, the languages the app ships: every language the app's i18n `resources` load, and
  every one of `locales` in `store/listing/listing.json`. An app language and its store code, such
  as `de` and `de-DE`, are one Locale. Two store codes of one language, such as `en-US` and `en-GB`,
  are two: the app's bundle goes with the one whose spelling it has, or with the first in
  `listing.json` when it could be either.
- **The source language**: the app's `fallbackLanguage`, unless its docs name another.
- **The app's own rules for words**: `GLOSSARY.md`, any glossary of the product in its docs, its
  design rules, and the Blocked terms, which `store/listing/blocked-terms.txt` keeps out of the
  listing.

Done when each Locale has its list of files and the number of texts in them, and a Locale that lacks
a surface the others have is noted for the answer.

## 2. Check the promises

A promise is a text that says what the app does, holds, costs or leaves out: a feature, a number, a
price, a trial, "works offline", "no account", "no tracking". List each one in the source language,
on the surfaces under review, and look for what makes it true: the spec says what is meant, and only
the code, the app config or `store/pricing/prices.json` shows that it is so. A feature with a ticket
and no code is not in the app.

A promise that is true only in part is false when a person who believed it would be let down. For
each false one, write the replacement in the source language now, and hold it to the same test.
Reviewers that each invent their own bring back a different idea per language.

Do this once, here: a reviewer then checks against the code only what its Locale promises beyond the
source.

Done when each promise reads true, false or not provable, with the `file:line` that shows it, and
each false one has its replacement.

## 3. One reviewer per Locale

Start a fresh agent for each Locale, the source language included, all at once. One agent reading
several languages lets the last ones pass on the strength of the first. Give each:

- its Locale, and the surfaces under review;
- the paths of its texts and of the same texts in the source language, with the count from step 1;
- the paths of the Locale's other surfaces, when not all are under review: they are read for the
  app's terms and stay out of the count, so a caption cannot name a thing otherwise than the screen
  does;
- the paths of the app's own rules for words;
- the promises of step 2 with their verdicts and replacements;
- the path of [`references/reviewer.md`](references/reviewer.md) in this skill, to read first: it
  holds what to look for and the shape of the answer.

Where you cannot start agents, take the Locales one after another yourself by the same file, and say
so in the answer.

Done when every Locale has an answer whose count of texts read equals the count given. Send a
reviewer that read fewer back for the rest.

## 4. Check the rows

A row is a claim until you check it: the text stands in the named file, word for word, and the row
holds to "A row" in [`references/reviewer.md`](references/reviewer.md). In the listing, the proposal
also holds no Blocked term of its field: one marked `indexed:` is kept out of the name, the subtitle
and the keywords only. A row that fails is mended or goes out.

Then read across the Locales:

- A defect of the source text has a full row in each Locale that shares it. The proposals say the
  same thing in each language, and the reason names the source's row.
- Where two Locales draw one string, their rows say that they are applied together.
- Where the same words stand in more places, such as a Board, another surface or a product doc, the
  row's "where" names each one, so the dev agrees to them all.

Done when every row is checked and every defect of the source has been looked for in each Locale.

## 5. Answer

One table per Locale, under a heading that names it and how many texts were read:

| #    | where                    | text               | proposal          | reason                                           |
| ---- | ------------------------ | ------------------ | ----------------- | ------------------------------------------------ |
| de-1 | `settings.export.action` | Daten exportierten | Daten exportieren | spelling: a participle where the infinitive goes |

- False promises come first, then what misleads or is wrong, then the rest.
- The `#` opens with the Locale as the heading writes it, such as `en-GB-1`, so the dev can answer
  "all but de-3".
- The reason is in the dev's language and says what the text means now and what it should mean, so a
  dev who does not read that Locale can still judge it.
- A false promise has a choice: the proposal is a text that holds to the test of step 2, and the
  reason says what is missing in the app.
- A Locale with no defect gets its heading and one line that says so.

Above the tables, when the app does not yet do the thing it is for: one line that says so. No
wording mends that, so it takes no row, and the proposals take the thing as done.

Below the tables: each promise that is not provable, with what you looked for, and what was not
reviewed, such as a Locale with no listing. Then ask the dev which rows to apply, and stop. Called
by another skill, return the tables to it instead: it asks the dev, in its own list.

Done when every Locale has its heading, with a table or the line that it has no defect.

## 6. Apply what the dev agreed to

Change each agreed row, in every place its "where" names, and nothing else:

- **a bundle or a listing file**: edit the text in place, so the rest of the file keeps its format;
- **a Board**: change it the way the app's `docs/design/README.md` says, and export the store images
  again when it is theirs;
- **a word the dev settled**: offer to add it to the app's `GLOSSARY.md`, so the next review holds
  to it.

Done when the app's Gate is green, and `pnpm bascripts store listing --offline` too after a change
to the listing. The upload to App Store Connect stays with the dev.
