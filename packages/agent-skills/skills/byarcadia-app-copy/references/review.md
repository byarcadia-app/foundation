# Review the words

The review reads, and the dev decides: until they agree to a row, every file stays as it is. It has two
parts, and the first comes before the second: whether the words do their job for the product, and
whether each language is right.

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

Then settle **the Locales**, the languages the app ships: every language the app's i18n `resources`
load, and every one of `locales` in `store/listing/listing.json`. An app language and its store code, such
as `de` and `de-DE`, are one Locale. Two store codes of one language, such as `en-US` and `en-GB`,
are two: the app's bundle goes with the one whose spelling it has, or with the first in
`listing.json` when it could be either.

Done when each Locale has its list of files and the number of texts in them, and a Locale that lacks
a surface the others have is noted for the answer.

## 2. Check the promises

A promise is a text that says what the app does, holds, costs or leaves out: a feature, a number, a
price, a trial, "works offline", "no account", "no tracking". So is a text deep in the app that says
what is going on or comes next: "a few seconds left", "it won't start over", "you can undo this".
List each one in the source language, on the surfaces under review, and look for what makes it true:
the spec says what is meant, and only the code, the app config or `store/pricing/prices.json` shows
that it is so. A feature with a ticket and no code is not in the app.

A promise that is true only in part is false when a person who believed it would be let down. For
each false one, write the replacement in the source language now, and hold it to the same test.
Reviewers that each invent their own bring back a different idea per language.

Do this once, here: a reviewer then checks against the code only what its Locale promises beyond the
source.

A **privacy promise** says what the app keeps, sends or leaves out about the person. One about what
the phone or a vendor never does reads false, not merely unprovable: iOS and the SDKs add data of
their own. Its replacement says what the app itself does, by [`words.md`](words.md).
`pnpm exec bascripts privacy-promises` finds the known wordings in the app's files, where its
`@byarcadia-app/scripts` has the command. It does not find every one, so read the texts too.

A privacy promise stands in more than one place, and a change to one is a search through all of
them, those outside the surfaces under review too:

- the app's privacy screen and its introduction;
- the permission texts iOS shows, in the app config and the files its `locales` names;
- the App Store description;
- the App Review notes, `store/review/notes.md`;
- the App Privacy answers, in `store/review/app-privacy.md` and as published in App Store Connect;
- the Privacy Policy and the landing page of the app's site, which the app's repository does not hold.

Done when each promise reads true, false or not provable, with the `file:line` that shows it, each
false one has its replacement, and each privacy promise that is false or changing has the list of
the places that hold it.

## 3. The product, in the source language

This comes before the languages: a translation of a line the dev is about to change is wasted. A
request about translations alone, or about spelling alone, skips it.

Start one fresh agent, and give it:

- the paths of the source language's texts, those of the surfaces under review first;
- the paths of the message, the brief, the spec and the app's own rules for words;
- the promises of step 2 with their verdicts and replacements;
- the path of [`product-reviewer.md`](product-reviewer.md), to read first.

Check its rows by step 5: fifteen at most. Put each false promise of the source ahead of them, as a
row of its own beside the fifteen, and number them all `p-1`, `p-2`. This is the **product table**.

- **The dev asked for the review**: show the product table by step 6 and ask which rows to apply.
  Apply them to the source language by step 7, then go on with step 4. With no row, go straight on.
- **Another skill asked, or the dev wants one answer**: go on at once, by
  [Texts that wait](#texts-that-wait).

Done when each row is checked, and the dev has answered or the texts that wait are listed.

## 4. One reviewer per Locale

Start a fresh agent for each Locale, the source language included, all at once. One agent reading
several languages lets the last ones pass on the strength of the first. Give each:

- its Locale, and the surfaces under review;
- the paths of its texts and of the same texts in the source language, with the count from step 1,
  less the [texts that wait](#texts-that-wait). A plural form counts as a text, a web address does
  not;
- the paths of the Locale's other surfaces, when not all are under review: they are read for the
  app's terms and stay out of the count, so a caption cannot name a thing otherwise than the screen
  does;
- the paths of the app's own rules for words;
- the promises of step 2 with their verdicts and replacements;
- the keys of the source texts that changed in step 3, or the product table when the dev has yet to
  decide on it. For a changed source text, each other Locale answers with a row that writes the text
  anew in its language;
- the path of [`reviewer.md`](reviewer.md), to read first: it holds what to look for and the shape of
  the answer.

Where you cannot start agents, take the product and then the Locales one after another yourself, by
the same files, and say so in the answer.

Done when every Locale has an answer whose count of texts read equals the count given. Send a
reviewer that read fewer back for the rest.

## 5. Check the rows

A row is a claim until you check it: the text stands in the named file, word for word. The proposal
fits its place by [`words.md`](words.md), and makes no promise that step 2 would call false. The row
holds to "A row" of the file its reviewer read. A row that fails is mended or goes out, and so does
one that nobody would miss: a dev who reads thirty small rows misses the three that count.

Across the Locales:

- A defect of the source text has a full row in each Locale that shares it, unless the text
  [waits](#texts-that-wait). The proposals say the same thing in each language, and the reason names
  the source's row.
- A false promise of the source has its row in the product table, and none in the source language's own.
- Where two Locales draw one string, their rows say that they are applied together.
- Where the same words stand in more places, such as a Board, another surface or a product doc, the
  row's "where" names each one, a Locale outside the review included, so the dev agrees to them all.
- A row that changes a privacy promise names every place of step 2 that holds it, in the same words
  or in others.

Done when every row is checked and every defect of the source has been looked for in each Locale.

## 6. Answer

The product table first, under a heading of its own, then one table per Locale, under a heading that
names it and how many texts were read:

| #    | where                    | text               | proposal          | reason                                           |
| ---- | ------------------------ | ------------------ | ----------------- | ------------------------------------------------ |
| de-1 | `settings.export.action` | Daten exportierten | Daten exportieren | spelling: a participle where the infinitive goes |

- False promises come first, then what misleads or is wrong, then the rest. The product table goes on
  with its reviewer's order, the most costly first.
- The `#` opens with the Locale as the heading writes it, such as `en-GB-1`, so the dev can answer
  "all but de-3".
- The reason is in the dev's language and says what the text means now and what it should mean, so a
  dev who does not read that Locale can still judge it.
- A false promise has a choice: the proposal is a text that holds to the test of step 2, and the
  reason says what is missing in the app.
- A text too long for a cell, such as a description, has one row per passage, so the dev can take one
  and leave another, and the whole new text in a block under the table.
- A Locale with no defect gets its heading and one line that says so.

Above the tables, when the app does not yet do the thing it is for: one line that says so. No
wording mends that, so it takes no row, and the proposals take the thing as done.

Below the tables: what only the dev can answer, the [texts that wait](#texts-that-wait), each
promise that is not provable, with what you looked for, two documents of the app that disagree on a
word, and what was not reviewed, such as a Locale with no listing. The true promises stay out. Then
ask the dev which rows to apply, and stop. Called by another skill, return the tables to it instead:
it asks the dev, in its own list.

A question the product review left open about the message goes to the dev with the tables. When the app
has no approved message, offer to settle it by [`message.md`](message.md).

Done when the product and every Locale have a heading, with a table or the line that there is no
defect, for each step that ran.

## 7. Apply what the dev agreed to

Change each agreed row, in every place its "where" names, and nothing else:

- **a bundle or a listing file**: edit the text in place, so the rest of the file keeps its format;
- **a Board**: change it the way the app's `docs/design/README.md` says, and export the store images
  again when it is theirs;
- **a text the app has no place for yet**: add its key in every language and show it where the row
  says. One that changes the layout of a screen is a ticket;
- **a word the dev settled**: offer to add it to the app's `GLOSSARY.md`, or to its message when it is
  about the voice, so the next review holds to it;
- **a privacy promise**: the App Privacy answers in App Store Connect and the site are the dev's. Give
  them the text for each, and ask them to run `/byarcadia-app-website-sync` in the site's repository.

Then review the [texts that waited](#texts-that-wait).

Done when the app's Gate is green, and `pnpm bascripts store listing --offline` too after a change
to the listing. The upload to App Store Connect stays with the dev.

## Texts that wait

When step 3 goes on before the dev has decided on the product table, a text with a row of the product
reviewer waits for that decision in every Locale but the source:

- **The source language** has none that wait: its reviewer reads every text, and the proposals of the
  product table too. A defect in one is mended in its own row.
- **In the other Locales** a text that waits gets no language review yet: it stays out of the count of
  step 4 and takes no row in step 5.
- **A false promise does not wait**: each Locale answers it with the replacement of step 2.
- **Once the dev has decided**, in step 7, the texts that waited get their language review, changed or
  not: steps 4 to 6 on those texts alone.
