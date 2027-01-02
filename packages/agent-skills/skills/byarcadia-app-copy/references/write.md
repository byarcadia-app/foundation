# Write the texts

## 1. Read before you write

- **The message.** With none approved, settle it first by [`message.md`](message.md); a single label
  or a small correction does not wait for it. With no dev at hand to approve it, write in the voice
  you would take, and say so. Its four texts show the voice, and may be used as they are where they
  still hold. Write around a field that is open, and ask.
- **The place.** The screen's spec, its Board, its Screen States and the texts before and after it.
- **What the texts state**, checked in the code or, for a screen not built yet, in the spec. Leave out
  what the spec itself calls unsure. Words the spec or a Board already has are a draft: say where yours
  differ, and why.

Write down for each place who reads it, what they want to know or decide there, and what worries
them.

Done when each text to write has that line.

## 2. Write the source language

Write the surface as one piece, by [`words.md`](words.md) and the app's voice: the first text says what
matters most, and none repeats another. Then read it as the person, top to bottom, with only the
screen in front of you.

- **An introduction** says on its first page what the app is. In an app with analytics, the
  introduction also says that the app counts usage, on the first page unless the app picks a later
  one, by `references/notice.md` of the `byarcadia-app-analytics` skill. A number in the introduction
  that is an example cannot be taken for the person's own.
- **A screen** has a text for each Screen State it draws.
- **A paywall** opens on what the person gets for the thing they were just doing. Price, length and
  renewal are said once and plainly.
- **A listing** opens on what the app is and for whom, then on what is free and what is paid: the
  store folds the rest away. The name, the subtitle and the keywords are not chosen here: a new app's are the dev's pick from the
  listing proposal of `byarcadia-app-keywords`.
- **A store image** has one headline with one idea, read at the size of a thumbnail.

Where you hesitate between two, show both and say what each gains. More than two leaves the work to
the dev.

Done when each text answers its line of step 1, holds to `words.md`, and a rival could not print the
ones that carry the message.

## 3. Agree, then the other languages

Show the dev the texts in a table: the place, the text, and a reason only where a choice needs one.
Called by another skill, return the table to it.

A new or changed privacy promise goes through every place that holds it, by step 2 of
[`review.md`](review.md).

After the yes, put them where the app keeps them: a bundle, a listing file, or a Board by the app's
`docs/design/README.md`. Write each other language anew from the message and the agreed text, as a
native would say it, rather than word for word.

Done when every language the app ships has every text and the app's Gate is green. For a whole
surface, offer the review of [`review.md`](review.md): whoever wrote a text is its worst reader.
