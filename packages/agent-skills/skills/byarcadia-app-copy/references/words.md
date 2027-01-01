# The rules for words

They hold in every byArcadia app, on every surface and in every language. What the app adds, its
message and its own voice, stands in its `docs/product/message.md`.

## In every app

- **True.** A text says only what the app does today, or, for a part not built yet, what its spec
  says. A fact, a number or a promise comes from the spec, the code or the prices file. A missing
  one is a question to the dev.
- **A privacy promise says what the app itself does**, never what the phone, a report or a vendor
  does. The app's code decides only what the app sends: an iPhone Backup holds the app's files, iOS
  writes the message of a crash, which can quote the name of a file, and an SDK adds data of its
  own. It holds for every text, the listing, the permission texts and the App Review notes included.
  The code has to bear out the new wording too:

  | nobody can hold it               | the app can hold it                                              |
  | -------------------------------- | ---------------------------------------------------------------- |
  | Your places stay on your iPhone  | The app keeps your places on this iPhone and sends none of them. |
  | It never leaves your iPhone      | The app sends it nowhere.                                        |
  | Your notes are never sent to us  | The app sends your notes to no one.                              |
  | No error report holds your notes | The app adds no notes to an error report.                        |

  A sentence that says where a thing is after a step, such as "the old file stays on this iPhone"
  when a move failed, is no such promise.

- **Plain.** The words the person would use for the thing, not the app's inside words or the
  developer's view of it.
- **To one person, as "you"**, informal in a language that has the choice.
- **Every word carries something.** A text without the word that says the same is the better text.
  Words that fit any product, such as seamless, effortless, powerful, unlock your potential, stand
  where a fact is missing: put the fact there.
- **The app shows, it does not praise itself.** "Simple", "honest" and "beautiful" are the person's
  to say. Say the thing that would make them say it.
- **Free and paid are clear before the person puts work in**: at the start of the listing's
  description and in the introduction. The description names no amount, since prices differ by
  country.
- **An error says three things**: what happened, whether the person's data is safe, and what to do
  now. It leaves out one that has no answer here, such as data where none is at stake. "Something
  went wrong" is for the crash screen alone.
- **A button says what happens when it is pressed.** Before a step that takes something away, such
  as a deletion or a reinstall, the text says what goes that the person might not expect, and what
  stays that they might fear for. That a deletion is final needs no sentence of its own, unless
  everything goes at once.

## Who speaks

The app speaks by its name or as "I", as its message says, in every language alike. "We" is out: the
person cannot tell who that is. Most texts need no speaker at all.

## The voice and the moment

The voice stays the same through the app. How much of it shows depends on the moment:

| more of the voice                                | plain, the voice barely heard                                          |
| ------------------------------------------------ | ---------------------------------------------------------------------- |
| the introduction, an empty state, a store image, | a payment, an error, a deletion, a permission: the person is deciding, |
| a thing finished                                 | or worried, and wants the fact                                         |

## A text earns its place

A text stays on a screen only when it says something the screen does not say yet, and holds for every
person who can see it. The rest reads as filler, however short, most of all on a form, a result or an
empty field.

- **One fact stands once.** A title, a status line and a row do not repeat each other.
- **A default name or heading is a fact the app knows**, never a guess at what happened. It leaves out
  the date and hour shown beside it, and tells this item from the next.
- **A placeholder names the field**, or gives an example any person could have. The one exception is
  a title field the person emptied, which shows the title the app composed, by "A list of saved
  items" of `byarcadia-app-design`.
- **An optional field stands without a line that explains or excuses it**: it is optional because
  nothing asks for it.

## A text that fits its place

- It answers what the person wants to know at that place, and says one thing.
- It keeps every `{{placeholder}}`, tag and line break that carries meaning, and reads well for each
  value and each plural form.
- It uses the app's one word for each thing, and Apple's name, in that language, for what belongs to
  iOS, such as Settings or Face ID.
- It fits: a button, a tab, a row label and a widget are short in every language. In the listing,
  `pnpm bascripts store listing --stats` prints how much of Apple's limit each field uses; where it
  cannot run, count the field yourself: the keywords in UTF-8 bytes, every other field in characters.
- In the listing it holds no Blocked term of its field: one marked `indexed:` is kept out of the
  name, the subtitle and the keywords only.
