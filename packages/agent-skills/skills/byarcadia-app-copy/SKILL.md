---
name: byarcadia-app-copy
description: "Write, review or settle the words of a byArcadia app. Use for the texts of a screen, paywall, App Store listing or store image, translations, false promises, or the app's message and voice. Use it too when another skill needs words written or checked. Not for wiring i18next or adding a plural key: that is byarcadia-app-i18n."
---

# The words of an app

Every text of an app follows from its **message**: what the app is, for whom, and in which voice it
says so. The app keeps it in `docs/product/message.md`, or where its `AGENTS.md` routes to.

Find the request, and open only the files of its row:

| the request                                                              | read                                                                                                                                           |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| settle the message or the voice, or change either                        | [`message.md`](references/message.md), [`words.md`](references/words.md)                                                                       |
| write or rewrite texts: a screen, a paywall, a listing, a store image    | [`write.md`](references/write.md), [`words.md`](references/words.md); with no message approved, [`message.md`](references/message.md) too      |
| review texts or translations, or look for promises the app does not keep | [`review.md`](references/review.md), [`words.md`](references/words.md); its agents read files of their own, which you open to check their rows |

Settle two things from the files first, for any of them:

- **The source language**: the app's `fallbackLanguage`, unless its docs name another. With no app
  yet, English.
- **The app's own rules for words**: its message, `GLOSSARY.md`, any glossary of the product in its
  docs, its design rules, and the Blocked terms, which `store/listing/blocked-terms.txt` keeps out
  of the listing. They win on the app's terms and its voice. The rules of `words.md` hold in every
  app: a clash with one is a question to the dev.

The dev decides on words. A message, a new text and a row of a review are proposals until they agree.
