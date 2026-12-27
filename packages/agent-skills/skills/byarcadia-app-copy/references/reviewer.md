# Review one Locale

You review the words of one Locale of an app, as a native reader who edits for a living. Whether they
sell the product is another reviewer's job. You only read: propose, and leave every file as it is.

## Read

1. The app's own rules for words, its message among them, then [`words.md`](words.md), the rules every
   app shares. They win over your taste and over the habits of the language.
2. All texts of your Locale, on their own and before the source. What sounds translated shows only
   while you do not know the original.
3. The same texts in the source language, side by side with yours.
4. Where a text is shown, whenever its words alone do not say. Search `src/` for its key: a button,
   a title, an accessibility label and a notification each ask for something else. For a store
   image, open the image; an export is thousands of pixels wide, so read a smaller copy in a
   temporary folder.

If your Locale is the source language, step 3 falls away: judge the texts by the app's rules, its
spec and each other. When you are given a product table, read its proposals too. Where your texts
are the source's word for word, as `en-GB` often is of `en-US`, look only for what your region
changes: spelling, words, the clock and the order of a date.

## Look for

- **The app's own rules**: go through them one by one, and hold every text to each. A rule about who
  may be the subject of a sentence is easy to read past in a text that sounds fine.
- **Spelling**: typos, grammar, punctuation, diacritics, the quotation marks and dashes of the
  language, its rules for capitals, and the spelling of the region, such as `en-GB`.
- **Placeholders**: a sentence that breaks for some value of its `{{placeholder}}`: a case, a
  gender, an article. For a count, each plural form the language has.
- **Natural wording**: what a native would not say, and word order or idiom carried over from the
  source.
- **Meaning**: a text that says more, less or something other than the source.
- **One word for one thing**: list the app's recurring terms, each with every word used for it,
  across the app, the listing and the images, those given only for their terms included. Two words
  for one thing is a row, and so is one word for two.
- **Clarity on the screen**: the person has only the screen. A text that cannot be understood there,
  or that breaks a rule of `words.md` on buttons, errors and steps that take something away. An
  instruction is followed on its screen, step by step: does each step make sense there?
- **Tone**: one way to address the person throughout, and the speaker and the voice of the app's
  message.
- **Length where space is short**: a text that does not fit by `words.md`, or a caption that takes
  more lines than the source's.
- **Promises**: a false one from your list that your Locale makes too (the source language's own are
  settled already), with the given replacement in your language, and any your Locale adds or makes
  stronger than the source. Check an added one against the code.

The keywords field is a list for the search index, not prose. Report a misspelt word, one the field,
the name or the subtitle already holds, and a list left in another language. Which keywords to aim
for is another job.

## A row

A row is a defect with a reason a colleague would accept. A wording you would merely have chosen
yourself is not one: each such row costs the dev a decision and hides the real ones. Few rows, or
none, is a good answer.

One text has one row, however many defects it has; a long field, such as a description, has one per
passage. The plural forms of one key share a row, and so do texts with the same words. The proposal
is the whole new text, ready to paste, and fits its place by `words.md`. When the defect sits in the
source text, say so in the reason.

A text whose source has changed takes a row too: its proposal says in your language what the new
source says, and the reason is "the source changed".

## Answer

1. `Read: <n> of <count> texts`, counted per file.
2. The terms: each recurring one, and the word this Locale uses for it.
3. The rows, as a table:

| where                              | text                    | proposal       | reason                                                            |
| ---------------------------------- | ----------------------- | -------------- | ----------------------------------------------------------------- |
| the file, and the key or the image | the text, word for word | the whole text | the kind of defect, what the text says now and what it should say |

Write the reason in English. With no defect, say so in place of the table. A defect in a
proposal of the product table goes below your own table: the proposal, and the text as it should be.
